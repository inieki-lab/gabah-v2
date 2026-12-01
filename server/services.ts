import { randomUUID } from 'node:crypto';
import { db, ServerAsset, ServerLoan, ServerAssetMovement, ServerNotification, ServerAuditLog, ServerUser, ServerMaintenance } from './db';
import { assertCategoryUsableForNewAsset, CANONICAL_TAXONOMY, resolveTaxonomyByHumanName } from './taxonomy';
import { AssetNumberingEngine } from './numbering';
import { resolveManagingUnitForOwnerDivision, validateManagingUnit } from './managing-unit';
import { validateAssetLocation, resolveAssetLocationIdByText } from './asset-location';
import { persistDataStore, reserveAssetNumberSequence, isPostgresPersistenceActive, isPostgresFailureLatched } from './persistence';
import { requestContext } from './requestContext';
import { canSeeContract } from './contracts';
import { isSuperadminActor, isAuditorActor, isReadOnlyActor, getUserRbacPolicies, hasRbacPermission, hasRbacScope, hasActorRbacScope } from './rbac-policy';
import { parseLoanDateTimestamp } from '../shared/loan-datetime';

/**
 * Infrastructure/software categories are never eligible for general loans.
 * Resolve policy from the authoritative category master, not client-supplied
 * fields. This also protects custom/renamed categories by checking their
 * canonical metadata and descriptive name.
 */
export function isNonLoanableInfrastructureAsset(asset: Partial<ServerAsset> & Record<string, any>): boolean {
  const code = String(asset.category_code || asset.asset_code || '').trim().toUpperCase();
  const catalog = Array.isArray(db.categories) && db.categories.length ? db.categories : CANONICAL_TAXONOMY;
  const category = catalog.find(item => String(item.code || '').trim().toUpperCase() === code);
  const mainType = String(category?.main_type || asset.main_type || '').trim().toUpperCase();
  const categoryType = String(category?.category_type || asset.category_type || '').trim().toLowerCase();
  const label = [category?.name, category?.description, asset.name, asset.category_name]
    .filter(Boolean).join(' ').toLowerCase();
  const protectedCodes = new Set(['HSV', 'HFW', 'HSTG', 'HNET', 'HUPS', 'HRCK', 'SLIC']);
  const protectedDescription = /\b(server|firewall|nas|san|storage|switch|router|access[ -]?point|network|jaringan|ups|rack|lisensi|license|software|saas)\b/i.test(label);
  return mainType === 'IT-S'
    || categoryType === 'license'
    || protectedCodes.has(code)
    || protectedDescription;
}

interface AssetScopeSpec { type: string; value: string | null }

/**
 * Dynamic RBAC Stage 13E: resolve the dynamic asset write authority of a user
 * from gabah_role_division_scopes. This mirrors the Stage 11 read semantics for
 * the scope types that denote *authority over a division area*:
 * - policy dinamis dengan is_superadmin → authority atas semua divisi.
 * - scope 'all' → authority atas semua aset.
 * - scope 'division:V' → authority atas aset owner_division === V (case-insensitive).
 * Scope 'own', 'unit', dan 'location' tetap pigura VISIBILITAS semata (Stage 11)
 * dan tidak pernah memberi wewenang tulis; keputusan kebijakan ini dibuat
 * eksplisit di docs/progress/dynamic-rbac-progress.md Tahap 13E — visibility bukan
 * mutability. Tanpa policy dinamis yang memberi authority → set kosong
 * (deny-by-default; pemanggil tetap memeriksa permission operasi & rule legacy).
 */
export function getDynamicAssetWriteAuthority(user: ServerUser): { all: boolean; divisions: Set<string>; excludedDivisions: Set<string> } {
  const result = { all: false, divisions: new Set<string>(), excludedDivisions: new Set<string>() };
  const policies = getUserRbacPolicies(String(user.id));
  for (const policy of policies) {
    if (policy.isSuperadmin) {
      result.all = true;
      result.divisions.clear();
      return result;
    }
    for (const scope of policy.scopes) {
      if (scope.module != null && scope.module !== '*' && scope.module !== 'assets') continue;
      if (scope.type === 'all') result.all = true;
      else if (scope.type === 'division') {
        const value = scope.value == null ? '' : String(scope.value).trim().toUpperCase();
        if (value) result.divisions.add(value);
      } else if (scope.type === 'division_except') {
        // An exclusion scope means broad owner coverage with a deny-list.
        result.all = true;
        const value = scope.value == null ? '' : String(scope.value).trim().toUpperCase();
        if (value) result.excludedDivisions.add(value);
      }
    }
  }
  return result;
}

/**
 * One domain-level mutation decision for assets. In PostgreSQL mode the
 * effective permission and explicit owner-division scope are both required.
 * JSON/file-store mode retains the narrow legacy owner mapping for compatibility.
 */
export function canMutateAssetOwner(actor: ServerUser, ownerDivision: string | null | undefined, permissionKey: string): boolean {
  if (isSuperadminActor(actor)) return true;
  const owner = String(ownerDivision || '').trim().toUpperCase();
  // Owner codes are configurable business domains (IT, GA, RPC/SC, PIBC,
  // and future operational owners). A non-empty owner is never sufficient:
  // PostgreSQL mode still requires operation permission + matching owner scope.
  // File-store has no authoritative owner-scope catalogue and therefore fails closed.

  if (isPostgresPersistenceActive()) {
    const authority = getDynamicAssetWriteAuthority(actor);
    return hasRbacPermission(String(actor.id), permissionKey)
      && (authority.divisions.has(owner) || (authority.all && !authority.excludedDivisions.has(owner)));
  }

  return false;
}

function textEquals(left: unknown, right: unknown): boolean {
  if (left == null || right == null) return false;
  return String(left).trim().toLowerCase() === String(right).trim().toLowerCase();
}

/**
 * Dynamic RBAC Stage 11: resolve asset visibility for a synthetic/custom role
 * from gabah_role_division_scopes. Rules (mirror hasRbacScope semantics on
 * data rows, evaluated per asset):
 * - policy dinamis dengan is_superadmin → semua aset.
 * - scope 'all' → semua aset.
 * - scope 'own' → aset yang ditugaskan ke user.
 * - scope 'division:V' → owner_division === V (case-insensitive).
 * - scope 'unit:V' → managing_unit_id identik atau nama unit pengelola identik.
 * - scope 'location:V' → asset_location_id/text/lokasi master identik.
 * Role dinamis tanpa scope sama sekali tidak melihat aset apa pun
 * (secure fallback yang sempit, menggantikan fallback all-seeing lama).
 */
function dynamicScopesForUser(user: ServerUser, module = 'assets'): AssetScopeSpec[] | null {
  const policies = getUserRbacPolicies(String(user.id));
  if (policies.length === 0) return null;
  if (policies.some(policy => policy.isSuperadmin)) return null; // handled by caller
  const scopes = policies
    .flatMap(policy => policy.scopes)
    .filter(scope => scope.module == null || scope.module === '*' || scope.module === module)
    .map(scope => ({ type: String(scope.type), value: scope.value == null ? null : String(scope.value) } as AssetScopeSpec));
  return scopes.length === 0 ? null : scopes;
}

function assetMatchesAssetScope(asset: ServerAsset, scope: AssetScopeSpec, user: ServerUser): boolean {
  const managingUnitNameById = new Map(db.orgUnits.map(unit => [String(unit.id), String(unit.name)]));
  const assetLocationNameById = new Map(db.assetLocations.map(location => [String(location.id), String(location.name)]));
  switch (scope.type) {
    case 'own':
      return asset.assigned_to?.id === String(user.id);
    case 'division':
      return textEquals(asset.owner_division, scope.value);
    case 'division_except':
      return !textEquals(asset.owner_division, scope.value);
    case 'unit':
      return textEquals(asset.managing_unit_id, scope.value)
        || (asset.managing_unit_id != null && textEquals(managingUnitNameById.get(String(asset.managing_unit_id)), scope.value));
    case 'location':
      return textEquals(asset.asset_location_id, scope.value)
        || (asset.asset_location_id != null && textEquals(assetLocationNameById.get(String(asset.asset_location_id)), scope.value))
        || textEquals(asset.location, scope.value);
    default:
      return false;
  }
}

/**
 * Dynamic RBAC Stage 11 (diperbarui Stage 13F): resolver visibilitas aset role
 * dinamis dari gabah_role_division_scopes dengan semantik sisi baca yang dapat
 * dipakai ulang oleh modul lain (mis. Maintenance) tanpa mengubah perilaku.
 */
export function assetVisibleUnderDynamicScopes(user: ServerUser, asset: ServerAsset): boolean {
  const owner = String(asset.owner_division || '').trim().toUpperCase();
  if (!owner) return false;
  const scopes = dynamicScopesForUser(user);
  if (scopes == null) return false; // tanpa policy/scope: deny-by-default
  const excluded = scopes.some(scope => scope.type === 'division_except' && textEquals(asset.owner_division, scope.value));
  const explicitOwnerGrant = scopes.some(scope => scope.type === 'division' && assetMatchesAssetScope(asset, scope, user));
  const otherScopedGrant = !excluded && scopes.some(scope =>
    !['all', 'division', 'division_except'].includes(scope.type) && assetMatchesAssetScope(asset, scope, user)
  );
  return explicitOwnerGrant || (!excluded && (
    scopes.some(scope => scope.type === 'all') ||
    otherScopedGrant ||
    scopes.some(scope => scope.type === 'division_except' && assetMatchesAssetScope(asset, scope, user))
  ));
}

function filterAssetsByDynamicScopes(assets: ServerAsset[], user: ServerUser): ServerAsset[] {
  if (getUserRbacPolicies(String(user.id)).some(policy => policy.isSuperadmin)) return assets;
  const scopes = dynamicScopesForUser(user);
  if (scopes == null) return [];
  const classifiedOwnerAssets = assets.filter(asset => String(asset.owner_division || '').trim().length > 0);
  return classifiedOwnerAssets.filter(asset => {
    const excluded = scopes.some(scope => scope.type === 'division_except' && textEquals(asset.owner_division, scope.value));
    const explicitOwnerGrant = scopes.some(scope => scope.type === 'division' && assetMatchesAssetScope(asset, scope, user));
    const otherScopedGrant = !excluded && scopes.some(scope =>
      !['all', 'division', 'division_except'].includes(scope.type) && assetMatchesAssetScope(asset, scope, user)
    );
    return explicitOwnerGrant || (!excluded && (
      scopes.some(scope => scope.type === 'all') ||
      otherScopedGrant ||
      scopes.some(scope => scope.type === 'division_except' && assetMatchesAssetScope(asset, scope, user))
    ));
  });
}

/**
 * Dynamic RBAC Stage 13F: resolver visibilitas jadwal pemeliharaan untuk actor
 * non-legacy. Jadwal adalah turunan datanya aset (owner_division & kategori)
 * sehingga scope-nya mengikuti semantik visibilitas aset Stage 11 atas aset
 * yang dirujuk schedule.asset_id. Jadwal tanpa aset yang dikenal disembunyikan
 * (fail closed). Superadmin dinilai di sisi pemanggil sebelum helper ini.
 */
export function filterMaintenanceSchedulesByDynamicScopes(schedules: ServerMaintenance[], user: ServerUser): ServerMaintenance[] {
  const assetById = new Map(db.assets.map(asset => [String(asset.id), asset]));
  return schedules.filter(schedule => {
    const asset = assetById.get(String(schedule.asset_id));
    return asset != null && assetVisibleUnderDynamicScopes(user, asset);
  });
}

export class GabahDomainService {
  /**
   * Log action to immutable audit trail
   */
  static recordAudit(action: string, entity: string, details: string, user: { name: string; role: string }, entityId?: string, persistImmediately = true) {
    const log: ServerAuditLog = {
      id: `LOG-${randomUUID()}`,
      action,
      entity,
      entity_id: entityId,
      user_name: user.name || 'System',
      user_role: user.role || 'System',
      details,
      // P2#9: stamp the originating client IP from the request context when the
      // write happens inside an HTTP request (undefined for boot-time writers).
      ip_address: requestContext.getStore()?.ip,
      timestamp: new Date().toISOString(),
    };
    db.auditLogs.unshift(log);
    if (persistImmediately) {
      persistDataStore().catch(err => console.warn('[GABAH Audit] Persistence notice:', err.message));
    }
    return log;
  }

  /**
   * Dispatch targeted notification based on role and division
   */
  static notify(data: {
    recipient_role?: string;
    recipient_division?: string;
    recipient_user_id?: string;
    recipient_unit_id?: string;
    title: string;
    message: string;
    severity: 'critical' | 'action_required' | 'warning' | 'info' | 'success';
    category: 'sla' | 'warranty' | 'loan' | 'movement' | 'disposal' | 'contract' | 'reconciliation' | 'system';
    link_type?: 'asset' | 'loan' | 'reconciliation';
    link_id?: string;
  }) {
    const notif: ServerNotification = {
      id: `NOTIF-${randomUUID()}`,
      recipient_role: data.recipient_role,
      recipient_division: data.recipient_division,
      recipient_user_id: data.recipient_user_id,
      title: data.title,
      message: data.message,
      severity: data.severity,
      category: data.category,
      link_type: data.link_type,
      link_id: data.link_id,
      is_read: false,
      created_at: new Date().toISOString(),
    };
    db.notifications.unshift(notif);
    return notif;
  }

  /**
   * Filter assets based on user's role and division scope
   */
  static getScopedAssets(user: ServerUser): ServerAsset[] {
    if (isSuperadminActor(user) || isAuditorActor(user)) return db.assets;

    const isEmployeeBaseline = !isSuperadminActor(user) && !isAuditorActor(user);

    if (!isPostgresPersistenceActive()) {
      // No database-backed role/scope policy exists in file-store mode.
      // Keep only personal assignments and the shared loanable pool; operational
      // owner visibility is available exclusively through PostgreSQL scopes.
      const personalOrLoanable = (asset: ServerAsset) =>
        asset.assigned_to?.id === user.id || asset.is_loanable === true;
      return isEmployeeBaseline ? db.assets.filter(personalOrLoanable) : [];
    }

    // PostgreSQL: combine employee personal baseline with every explicitly
    // assigned dynamic role scope. A Karyawan can receive extra job-function
    // roles without changing employee identity or office location.
    const dynamicAssets = filterAssetsByDynamicScopes(db.assets, user);
    const canReadItWorkstations = hasRbacPermission(String(user.id), 'assets.read.it_workstations');
    const isItWorkstation = (asset: ServerAsset) =>
      ['HLT', 'HPC'].includes(String(asset.category_code || '').trim().toUpperCase());
    // This read-only exception is a capability, not a primary-role shortcut.
    // Any explicitly assigned role can grant it, while the category + IT owner
    // filter prevents access to servers, network infrastructure, or IT write paths.
    const readOnlyItWorkstations = canReadItWorkstations
      ? db.assets.filter(asset =>
        String(asset.owner_division || '').toUpperCase() === 'IT' && isItWorkstation(asset)
      )
      : [];

    const personalAssets = isEmployeeBaseline
      ? db.assets.filter(asset => asset.assigned_to?.id === user.id || asset.is_loanable)
      : [];
    const visibleIds = new Set([...personalAssets, ...dynamicAssets, ...readOnlyItWorkstations].map(asset => asset.id));
    return db.assets.filter(asset => visibleIds.has(asset.id));
  }

  /**
   * Authoritative Asset Creation
   */
  static async createAsset(payload: {
    category_name_or_code?: string;
    category_code?: string;
    category_name?: string;
    owner_division?: string;
    /** T2B-1: unit operasional pengelola aset (relasi org_units.id).
     *  Tidak memengaruhi owner_division, RBAC, maupun asset numbering. */
    managing_unit_id?: string | null;
    /** T2B-2: lokasi fisik aset (relasi asset_locations.id) — master terpisah
     *  dari unit & lokasi kantor user. Nullable; bila tidak dispesifikasikan,
     *  resolusi deterministik dari teks `location` (exact-match, tidak menebak). */
    asset_location_id?: string | null;
    name: string;
    corporate_asset_number?: string | null;
    brand?: string;
    model?: string;
    serial_number?: string;
    specifications?: string;
    purchase_date?: string;
    purchase_price?: number;
    warranty_until?: string;
    location?: string;
    is_loanable?: boolean;
    condition?: 'new' | 'good' | 'fair' | 'poor' | 'broken';
    assigned_to_user_id?: string;
    license_detail?: any;
    notes?: string;
  }, actor: ServerUser, persistAudit = true): Promise<ServerAsset> {
    // Initial custody is a relational assignment, not a best-effort label.
    // Validate it before numbering or mutating any asset data.
    const assignedToId = payload.assigned_to_user_id == null ? '' : String(payload.assigned_to_user_id).trim();
    const assignedUser = assignedToId
      ? db.users.find(user => user.id === assignedToId && user.is_active)
      : undefined;
    if (assignedToId && !assignedUser) {
      throw Object.assign(new Error('User penerima tidak ditemukan atau akun sudah nonaktif.'), { statusCode: 404 });
    }

    // 1. Resolve taxonomy strictly from server master.
    // T2B-3: master kategori (`db.categories`, hasil CRUD Admin GABAH) adalah
    // satu-satunya sumber kebenaran — kode/name kategori kustom, edit nama,
    // dan status aktif/nonaktif semuanya berlaku di sini. CANONICAL_TAXONOMY
    // tetap menjadi fallback bila master kosong.
    const rawCategory = payload.category_name_or_code || payload.category_code || payload.category_name || '';
    const categoryCatalog = (Array.isArray(db.categories) && db.categories.length > 0)
      ? db.categories
      : CANONICAL_TAXONOMY;
    // owner_division is only a resolver hint for shared legacy categories
    // (for example KDR/MSN); the resolved taxonomy object remains the source
    // of truth for owner. It is never copied directly into resolvedOwnerDivision.
    let taxonomy = resolveTaxonomyByHumanName(rawCategory, payload.owner_division, categoryCatalog);
    // Kategori nonaktif ditolak sebagai pilihan BARU (400); input kosong tidak
    // ditolak (resolusi default) — lihat fallback aktif di bawah.
    assertCategoryUsableForNewAsset(taxonomy, rawCategory, categoryCatalog);
    if (!rawCategory.trim() && taxonomy.is_active === false) {
      // Kategori default untuk divisi ini sedang nonaktif → gunakan kategori
      // aktif lain milik divisi yang sama (deterministik, tidak menebak di
      // luar divisi), agar pembuatan aset tidak lumpuh oleh disable master.
      const alt = categoryCatalog.find(c => c && c.is_active !== false && c.owner_division === taxonomy.owner_division)
        || categoryCatalog.find(c => c && c.is_active !== false);
      if (alt) taxonomy = alt;
    }

    // Enforce Corporate Rules:
    // a) All IT items (IT-H & IT-S) belong to IT. GA only has read-only access.
    let resolvedOwnerDivision: string = taxonomy.owner_division;
    if (taxonomy.main_type === 'IT-H' || taxonomy.main_type === 'IT-S' || taxonomy.category_type === 'IT' || taxonomy.category_type === 'License') {
      resolvedOwnerDivision = 'IT';
    } else if (taxonomy.code === 'INV-F') {
      // b) All furniture (INV-F) belongs to GA ALWAYS, regardless of where it is physically placed.
      resolvedOwnerDivision = 'GA';
    }
    // For every non-IT/GA category, ownership comes only from the category
    // master. Request payloads cannot override the configured owner domain.

    // SC/PIBC are historical office/location labels, not valid owner domains
    // for new assets. UNASSIGNED is also fail-closed until an owner is reviewed.
    if (['SC', 'PIBC', 'UNASSIGNED'].includes(String(resolvedOwnerDivision || '').trim().toUpperCase())) {
      throw Object.assign(
        new Error('Owner SC/PIBC adalah kode lokasi legacy, bukan owner aset baru. Owner yang belum terklasifikasi juga harus direview terlebih dahulu.'),
        { statusCode: 409 }
      );
    }

    const configuredOwner = (db.divisions || []).some(division =>
      division.is_active !== false &&
      String(division.code || '').trim().toUpperCase() === String(resolvedOwnerDivision || '').trim().toUpperCase()
    );
    if (!configuredOwner) {
      throw new Error(`Owner aset "${resolvedOwnerDivision}" belum terdaftar pada master divisi/owner. Tambahkan melalui Administrasi Master Divisi terlebih dahulu.`);
    }

    // Authorization is based on the effective create permission AND explicit owner scope.
    if (!canMutateAssetOwner(actor, resolvedOwnerDivision, 'assets.create')) {
      throw new Error(`Akses ditolak: Anda tidak memiliki kewenangan membuat aset dengan owner ${resolvedOwnerDivision}.`);
    }

    // Check for duplicate serial number
    if (payload.serial_number && payload.serial_number.trim()) {
      const existingSN = db.assets.find(
        a => a.serial_number && a.serial_number.trim().toLowerCase() === payload.serial_number!.trim().toLowerCase()
      );
      if (existingSN) {
        throw new Error(`Nomor Seri (Serial Number) "${payload.serial_number.trim()}" sudah terdaftar pada aset ${existingSN.asset_number} (${existingSN.name}).`);
      }
    }

    // Check for duplicate corporate/Accurate asset number
    if (payload.corporate_asset_number && payload.corporate_asset_number.trim()) {
      const existingERP = db.assets.find(
        a => a.corporate_asset_number && a.corporate_asset_number.trim().toLowerCase() === payload.corporate_asset_number!.trim().toLowerCase()
      );
      if (existingERP) {
        throw new Error(`Nomor Aset Accurate/ERP "${payload.corporate_asset_number.trim()}" sudah terdaftar pada aset ${existingERP.asset_number} (${existingERP.name}).`);
      }
    }

    // 3. Reserve the official asset number. PostgreSQL uses one atomic UPSERT
    // counter shared by every app instance. File-store development retains the
    // in-memory engine; PostgreSQL errors never fall back to a local counter.
    const numberingYear = new Date().getFullYear();
    let assetNumber: string;
    if (isPostgresFailureLatched()) {
      throw Object.assign(new Error('Penomoran aset ditolak karena PostgreSQL authoritative store sedang degraded. Restart layanan setelah database pulih.'), { statusCode: 503 });
    }
    if (isPostgresPersistenceActive()) {
      const reservation = await reserveAssetNumberSequence(resolvedOwnerDivision, taxonomy.code, numberingYear);
      assetNumber = AssetNumberingEngine.formatReservedAssetNumber(
        resolvedOwnerDivision,
        taxonomy.code,
        numberingYear,
        reservation.sequence,
        reservation,
      );
    } else {
      assetNumber = AssetNumberingEngine.generateAssetNumber(resolvedOwnerDivision, taxonomy.code, numberingYear);
    }

    // T2B-1: managing unit operasional — divalidasi terhadap master org_units
    // (harus ada & aktif). Jika tidak dispesifikasikan, diisi hasil resolusi
    // berbasis ownership (owner_division), BUKAN lokasi. owner_division, RBAC,
    // dan asset number TIDAK berubah oleh field ini.
    let managingUnitId: string | null;
    if (payload.managing_unit_id !== undefined) {
      // Melempar Error (→ 400 di route) bila unit tidak ada / nonaktif.
      managingUnitId = validateManagingUnit(payload.managing_unit_id);
    } else {
      managingUnitId = resolveManagingUnitForOwnerDivision(resolvedOwnerDivision);
    }

    // T2B-2: lokasi fisik aset — divalidasi terhadap master asset_locations
    // (terdaftar; nonaktif tidak dapat dipilih untuk aset baru). Jika tidak
    // dispesifikasikan, resolusi deterministik exact-match dari teks `location`
    // (tidak cocok unik → null, tidak menebak). Lokasi fisik TIDAK
    // memengaruhi owner_division, managing unit, RBAC, maupun asset number.
    let assetLocationId: string | null;
    if (payload.asset_location_id !== undefined) {
      // Melempar Error (→ 400 di route) bila lokasi tidak ada / nonaktif.
      assetLocationId = validateAssetLocation(payload.asset_location_id);
    } else {
      assetLocationId = resolveAssetLocationIdByText(payload.location);
    }

    // 4. Resolve assignment if provided. Infrastructure/software categories
    // are forced non-loanable even when an API caller submits is_loanable=true.
    const policyAsset = { category_code: taxonomy.code, category_type: taxonomy.category_type, name: payload.name } as any;
    const effectiveLoanable = !isNonLoanableInfrastructureAsset(policyAsset)
      && (payload.is_loanable ?? taxonomy.is_loanable_by_default);
    let assignedObj = null;
    let initialStatus: ServerAsset['status'] = effectiveLoanable ? 'available' : 'active';

    if (assignedUser) {
      assignedObj = {
        id: assignedUser.id,
        name: assignedUser.name,
        email: assignedUser.email,
        department: assignedUser.department,
        assigned_date: new Date().toISOString().split('T')[0],
      };
      initialStatus = 'assigned';
    }

    const newAsset: ServerAsset = {
      id: `AST-${randomUUID()}`,
      asset_number: assetNumber,
      corporate_asset_number: payload.corporate_asset_number || null,
      name: payload.name.trim(),
      category_code: taxonomy.code,
      category_type: taxonomy.category_type,
      owner_division: resolvedOwnerDivision,
      managing_unit_id: managingUnitId,
      asset_location_id: assetLocationId,
      brand: payload.brand?.trim() || '',
      model: payload.model?.trim() || '',
      serial_number: payload.serial_number?.trim() || `SN-${Date.now().toString().slice(-6)}`,
      specifications: payload.specifications?.trim() || '',
      purchase_date: payload.purchase_date || new Date().toISOString().split('T')[0],
      purchase_price: Number(payload.purchase_price) || 0,
      warranty_until: payload.warranty_until || new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString().split('T')[0],
      status: initialStatus,
      condition: payload.condition || 'new',
      location: payload.location?.trim() || 'Head Office - Gudang Utama',
      is_loanable: effectiveLoanable,
      assigned_to: assignedObj,
      license_detail: payload.license_detail,
      notes: payload.notes?.trim(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    db.assets.unshift(newAsset);

    // Record audit
    this.recordAudit('ASSET_CREATED', 'Assets', `Mendaftarkan aset baru ${newAsset.asset_number} (${newAsset.name}) [Owner: ${newAsset.owner_division}]`, actor, newAsset.id, persistAudit);

    return newAsset;
  }

  /**
   * Asset Assignment Mutation
   */
  static assignAsset(assetId: string, targetUserId: string, reason: string, actor: ServerUser, persistAudit = true): ServerAsset {
    const asset = db.assets.find(a => a.id === assetId);
    if (!asset) throw new Error('Aset tidak ditemukan');

    if (!canMutateAssetOwner(actor, asset.owner_division, 'assets.assign')) {
      throw Object.assign(new Error('Akses ditolak: Anda tidak memiliki permission assign pada domain pemilik aset ini.'), { statusCode: 403 });
    }

    // Loan workflow is the sole authority for custody while a loan is approved
    // or physically borrowed. Direct assignment/unassignment must not bypass it.
    const activeLoan = (db.loans || []).find(loan =>
      loan.asset_id === asset.id && ['approved', 'borrowed'].includes(loan.status)
    );
    if (activeLoan) {
      throw Object.assign(
        new Error(`Aset sedang terikat pinjaman ${activeLoan.loan_number} (${activeLoan.status}); selesaikan proses pinjaman terlebih dahulu.`),
        { statusCode: 409 },
      );
    }

    const normalizedTargetUserId = String(targetUserId ?? '').trim();
    const previousUser = asset.assigned_to?.name || 'Gudang / Pool';

    // Support Unassign (Return to Pool/Warehouse as available/idle)
    if (!normalizedTargetUserId) {
      asset.assigned_to = undefined;
      asset.status = 'available';
      asset.updated_at = new Date().toISOString();

      const movement: ServerAssetMovement = {
        id: `MOV-${randomUUID()}`,
        asset_id: asset.id,
        asset_number: asset.asset_number,
        from_user_name: previousUser,
        to_user_id: '',
        to_user_name: 'Gudang / Pool (Tersedia)',
        from_location: asset.location,
        to_location: asset.location,
        reason: reason || 'Pengembalian aset ke gudang/pool penampungan (Idle)',
        performed_by_id: actor.id,
        performed_by_name: actor.name,
        created_at: new Date().toISOString(),
      };
      db.movements.unshift(movement);
      this.recordAudit('ASSET_UNASSIGNED', 'Assets', `Melepaskan penugasan aset ${asset.asset_number} dari ${previousUser} kembali ke Pool Gudang`, actor, asset.id, persistAudit);
      return asset;
    }

    const targetUser = db.users.find(u => u.id === normalizedTargetUserId && u.is_active);
    if (!targetUser) {
      throw Object.assign(new Error('User penerima tidak ditemukan atau akun sudah nonaktif.'), { statusCode: 404 });
    }

    asset.assigned_to = {
      id: targetUser.id,
      name: targetUser.name,
      email: targetUser.email,
      department: targetUser.department,
      assigned_date: new Date().toISOString().split('T')[0],
    };
    asset.status = 'assigned';
    asset.updated_at = new Date().toISOString();

    // Record movement
    const movement: ServerAssetMovement = {
      id: `MOV-${randomUUID()}`,
      asset_id: asset.id,
      asset_number: asset.asset_number,
      from_user_name: previousUser,
      to_user_id: targetUser.id,
      to_user_name: targetUser.name,
      from_location: asset.location,
      to_location: asset.location,
      reason: reason || 'Penugasan aset karyawan',
      performed_by_id: actor.id,
      performed_by_name: actor.name,
      created_at: new Date().toISOString(),
    };
    db.movements.unshift(movement);

    this.recordAudit('ASSET_ASSIGNED', 'Assets', `Menugaskan aset ${asset.asset_number} dari ${previousUser} ke ${targetUser.name}`, actor, asset.id, persistAudit);
    return asset;
  }

  /**
   * Asset Location Movement Mutation
   */
  static moveAsset(assetId: string, newLocation: string, reason: string, actor: ServerUser, persistAudit = true): ServerAsset {
    const asset = db.assets.find(a => a.id === assetId);
    if (!asset) throw new Error('Aset tidak ditemukan');

    if (!canMutateAssetOwner(actor, asset.owner_division, 'assets.move')) {
      throw Object.assign(new Error('Akses ditolak: Anda tidak memiliki permission move pada domain pemilik aset ini.'), { statusCode: 403 });
    }

    // Keep physical location aligned with custody: an approved reservation or
    // active loan cannot be relocated through the generic asset movement path.
    const activeLoan = (db.loans || []).find(loan =>
      loan.asset_id === asset.id && ['approved', 'borrowed'].includes(loan.status)
    );
    if (activeLoan) {
      throw Object.assign(
        new Error(`Aset terikat pinjaman ${activeLoan.loan_number} (${activeLoan.status}); relokasi fisik ditolak sampai proses pinjaman selesai.`),
        { statusCode: 409 },
      );
    }

    const normalizedLocation = typeof newLocation === 'string' ? newLocation.trim() : '';
    if (!normalizedLocation || normalizedLocation.length > 300) {
      throw Object.assign(new Error('Lokasi baru wajib diisi dan maksimal 300 karakter.'), { statusCode: 400 });
    }
    if (reason !== undefined && (typeof reason !== 'string' || reason.length > 1000)) {
      throw Object.assign(new Error('Alasan perpindahan maksimal 1.000 karakter.'), { statusCode: 400 });
    }

    const oldLocation = asset.location;
    asset.location = normalizedLocation;
    // T2B-2: reolusi deterministik relasi lokasi fisik dari teks baru
    // (exact-match unik → set; selain itu null — tidak menebak).
    asset.asset_location_id = resolveAssetLocationIdByText(normalizedLocation);
    asset.updated_at = new Date().toISOString();

    const movement: ServerAssetMovement = {
      id: `MOV-${randomUUID()}`,
      asset_id: asset.id,
      asset_number: asset.asset_number,
      from_location: oldLocation,
      to_location: normalizedLocation,
      reason: reason || 'Relokasi fisik aset',
      performed_by_id: actor.id,
      performed_by_name: actor.name,
      created_at: new Date().toISOString(),
    };
    db.movements.unshift(movement);

    this.recordAudit('ASSET_MOVED', 'Assets', `Memindahkan lokasi aset ${asset.asset_number} dari "${oldLocation}" ke "${normalizedLocation}"`, actor, asset.id, persistAudit);

    return asset;
  }

  /**
   * Asset Lifecycle Mutation (Repair, Damaged, Cannibalize, Disposal, Auction)
   */
  static mutateLifecycle(assetId: string, action: 'repair' | 'damaged' | 'cannibalize' | 'propose_disposal' | 'approve_disposal' | 'auction', notes: string, actor: ServerUser, persistAudit = true): ServerAsset {
    const asset = db.assets.find(a => a.id === assetId);
    if (!asset) throw new Error('Aset tidak ditemukan');

    if (!canMutateAssetOwner(actor, asset.owner_division, 'assets.lifecycle')) {
      throw Object.assign(new Error('Akses ditolak: Anda tidak memiliki permission lifecycle pada domain pemilik aset ini.'), { statusCode: 403 });
    }

    const allowedActions = ['repair', 'damaged', 'cannibalize', 'propose_disposal', 'approve_disposal', 'auction'] as const;
    if (!allowedActions.includes(action as any)) {
      throw Object.assign(new Error('Aksi lifecycle aset tidak valid.'), { statusCode: 400 });
    }
    if (notes !== undefined && (typeof notes !== 'string' || notes.length > 2000)) {
      throw Object.assign(new Error('Catatan lifecycle maksimal 2.000 karakter.'), { statusCode: 400 });
    }
    const activeLoan = (db.loans || []).find(loan =>
      loan.asset_id === asset.id && ['approved', 'borrowed'].includes(loan.status)
    );
    if (activeLoan) {
      throw Object.assign(
        new Error(`Lifecycle aset tidak dapat diubah selama pinjaman ${activeLoan.loan_number} berstatus ${activeLoan.status}.`),
        { statusCode: 409 },
      );
    }

    switch (action) {
      case 'repair':
        asset.status = 'in_repair';
        break;
      case 'damaged':
        asset.status = 'damaged';
        asset.condition = 'broken';
        break;
      case 'cannibalize':
        asset.status = 'cannibalized';
        asset.condition = 'broken';
        break;
      case 'propose_disposal':
        asset.status = 'pending_disposal';
        break;
      case 'approve_disposal':
        if (!isSuperadminActor(actor)) {
          throw new Error('Hanya Admin GABAH yang berwenang menyetujui penghapusan aset.');
        }
        asset.status = 'disposed';
        break;
      case 'auction':
        asset.status = 'pending_auction';
        break;
    }

    asset.updated_at = new Date().toISOString();
    this.recordAudit('LIFECYCLE_MUTATION', 'Assets', `Mutasi lifecycle aset ${asset.asset_number} -> ${asset.status}: ${notes}`, actor, asset.id, persistAudit);

    return asset;
  }

  /**
   * Loan Request & Collision Detection
   */
  /**
   * Validate every asset in a multi-asset request before creating any loan,
   * notification, audit record, or consuming a loan number.
   */
  static requestLoansBatch(payload: {
    asset_ids: string[];
    borrower_id?: string;
    purpose: string;
    start_date: string;
    due_date: string;
    borrower_phone?: string;
  }, actor: ServerUser): ServerLoan[] {
    if (isReadOnlyActor(actor)) {
      throw Object.assign(new Error('Akses ditolak: akun ini memiliki kebijakan read-only.'), { statusCode: 403 });
    }
    if (!Array.isArray(payload.asset_ids) || payload.asset_ids.length === 0) {
      throw Object.assign(new Error('Minimal satu aset harus dipilih untuk pengajuan pinjaman.'), { statusCode: 400 });
    }
    const assetIds = payload.asset_ids.map(id => typeof id === 'string' ? id.trim() : '');
    if (assetIds.some(id => !id) || new Set(assetIds).size !== assetIds.length) {
      throw Object.assign(new Error('Daftar aset pinjaman mengandung ID kosong atau duplikat.'), { statusCode: 400 });
    }

    const borrowerId = payload.borrower_id === undefined || payload.borrower_id === null
      ? String(actor.id)
      : String(payload.borrower_id).trim();
    if (!borrowerId) throw Object.assign(new Error('ID peminjam tidak valid.'), { statusCode: 400 });
    if (borrowerId !== actor.id && !isSuperadminActor(actor)) {
      throw Object.assign(new Error('Pengajuan pinjaman hanya dapat dibuat untuk akun sendiri.'), { statusCode: 403 });
    }
    const borrower = db.users.find(user => user.id === borrowerId && user.is_active);
    if (!borrower) {
      throw Object.assign(new Error('Pengguna peminjam tidak ditemukan atau akun sudah nonaktif.'), { statusCode: 404 });
    }
    if (payload.borrower_phone !== undefined
      && (typeof payload.borrower_phone !== 'string' || payload.borrower_phone.includes('\u0000') || payload.borrower_phone.trim().length > 40)) {
      throw Object.assign(new Error('Nomor telepon peminjam tidak valid (maksimal 40 karakter).'), { statusCode: 400 });
    }
    if (typeof payload.purpose !== 'string' || payload.purpose.includes('\u0000') || !payload.purpose.trim() || payload.purpose.length > 2000) {
      throw Object.assign(new Error('Tujuan peminjaman wajib diisi (maksimal 2.000 karakter).'), { statusCode: 400 });
    }

    // Use the same Jakarta-aware parser as the single-item workflow.
    const start = parseLoanDateTimestamp(payload.start_date);
    const due = parseLoanDateTimestamp(payload.due_date);
    if (!Number.isFinite(start) || !Number.isFinite(due) || start >= due) {
      throw Object.assign(new Error('Jadwal peminjaman tidak valid. Gunakan tanggal YYYY-MM-DD yang benar dan tanggal kembali harus setelah tanggal mulai.'), { statusCode: 400 });
    }

    // Full read-only preflight: no shared collection or sequence is mutated here.
    for (const assetId of assetIds) {
      const asset = db.assets.find(item => item.id === assetId);
      if (!asset) throw Object.assign(new Error('Aset tidak ditemukan.'), { statusCode: 404 });
      if (isNonLoanableInfrastructureAsset(asset as any)) {
        throw Object.assign(new Error('Perangkat infrastruktur/server dan lisensi tidak boleh diajukan melalui peminjaman umum.'), { statusCode: 409 });
      }
      if (!asset.is_loanable) {
        throw Object.assign(new Error('Aset ini tidak dikonfigurasikan sebagai aset pinjaman (pool).'), { statusCode: 409 });
      }
      const outstanding = db.loans.find(loan =>
        loan.asset_id === asset.id && ['active', 'borrowed', 'overdue'].includes(String(loan.status))
      );
      if (outstanding) {
        throw Object.assign(new Error('Aset sedang dipinjam dan belum dikembalikan. Pilih barang lain.'), { statusCode: 409 });
      }
      if (asset.status !== 'available') {
        throw Object.assign(new Error(`Aset tidak tersedia untuk dipinjam (status saat ini: "${asset.status}").`), { statusCode: 409 });
      }
      const conflicting = db.loans.find(loan => {
        if (loan.asset_id !== asset.id || !['approved', 'borrowed'].includes(loan.status)) return false;
        const existingStart = parseLoanDateTimestamp(loan.start_date);
        const existingDue = parseLoanDateTimestamp(loan.due_date);
        return start < existingDue && due > existingStart;
      });
      if (conflicting) {
        throw Object.assign(new Error(`Tabrakan Jadwal! Aset "${asset.name}" (${asset.asset_number}) sudah dipinjam / disetujui pada periode tersebut (${conflicting.start_date.split('T')[0]} s/d ${conflicting.due_date.split('T')[0]}).`), { statusCode: 409 });
      }
    }

    return assetIds.map(asset_id => this.requestLoan({
      ...payload,
      borrower_id: borrowerId,
      asset_id,
    }, actor));
  }

  static requestLoan(payload: {
    asset_id: string;
    borrower_id: string;
    purpose: string;
    start_date: string;
    due_date: string;
    borrower_phone?: string;
  }, actor: ServerUser): ServerLoan {
    if (isReadOnlyActor(actor)) {
      throw Object.assign(new Error('Akses ditolak: akun ini memiliki kebijakan read-only.'), { statusCode: 403 });
    }
    // Self-service requests may only be created for the authenticated borrower.
    // Creating on behalf of another employee is a separate delegated capability;
    // until that capability exists, only Super Admin may set another borrower.
    const requestedBorrowerId = payload.borrower_id === undefined || payload.borrower_id === null
      ? String(actor.id)
      : String(payload.borrower_id).trim();
    if (!requestedBorrowerId) {
      throw Object.assign(new Error('ID peminjam tidak valid.'), { statusCode: 400 });
    }
    if (requestedBorrowerId !== actor.id && !isSuperadminActor(actor)) {
      throw Object.assign(new Error('Pengajuan pinjaman hanya dapat dibuat untuk akun sendiri.'), { statusCode: 403 });
    }
    const borrower = db.users.find(user => user.id === requestedBorrowerId && user.is_active);
    if (!borrower) {
      throw Object.assign(new Error('Pengguna peminjam tidak ditemukan atau akun sudah nonaktif.'), { statusCode: 404 });
    }
    if (payload.borrower_phone !== undefined
      && (typeof payload.borrower_phone !== 'string' || payload.borrower_phone.includes('\u0000') || payload.borrower_phone.trim().length > 40)) {
      throw Object.assign(new Error('Nomor telepon peminjam tidak valid (maksimal 40 karakter).'), { statusCode: 400 });
    }
    const borrowerPhone = typeof payload.borrower_phone === 'string' && payload.borrower_phone.trim()
      ? payload.borrower_phone.trim()
      : (borrower.phone || '-');

    const assetId = String(payload.asset_id || '').trim();
    if (!assetId) throw Object.assign(new Error('ID aset wajib diisi.'), { statusCode: 400 });
    const asset = db.assets.find(a => a.id === assetId);
    if (!asset) throw Object.assign(new Error('Aset tidak ditemukan.'), { statusCode: 404 });
    if (isNonLoanableInfrastructureAsset(asset as any)) {
      throw Object.assign(new Error('Perangkat infrastruktur/server dan lisensi tidak boleh diajukan melalui peminjaman umum.'), { statusCode: 409 });
    }
    if (!asset.is_loanable) throw Object.assign(new Error('Aset ini tidak dikonfigurasikan sebagai aset pinjaman (pool).'), { statusCode: 409 });
    // A borrowed/overdue loan is authoritative even if an inventory snapshot
    // was stale and still reports the asset as available.
    const outstandingBorrowedLoan = db.loans.find(loan =>
      loan.asset_id === asset.id && ['active', 'borrowed', 'overdue'].includes(String(loan.status))
    );
    if (outstandingBorrowedLoan) {
      throw Object.assign(new Error('Aset sedang dipinjam dan belum dikembalikan. Pilih barang lain.'), { statusCode: 409 });
    }
    if (asset.status !== 'available') {
      throw Object.assign(new Error(`Aset tidak tersedia untuk dipinjam (status saat ini: "${asset.status}").`), { statusCode: 409 });
    }
    if (typeof payload.purpose !== 'string' || payload.purpose.includes('\u0000') || !payload.purpose.trim() || payload.purpose.length > 2000) {
      throw Object.assign(new Error('Tujuan peminjaman wajib diisi (maksimal 2.000 karakter).'), { statusCode: 400 });
    }

    const parseLoanDate = (value: unknown): { text: string; timestamp: number } => {
      const text = typeof value === 'string' ? value.trim() : '';
      // datetime-local and legacy date-only values are company-local Asia/Jakarta.
      return { text, timestamp: parseLoanDateTimestamp(text) };
    };
    const startDate = parseLoanDate(payload.start_date);
    const dueDate = parseLoanDate(payload.due_date);
    const start = startDate.timestamp;
    const due = dueDate.timestamp;
    if (!Number.isFinite(start) || !Number.isFinite(due) || start >= due) {
      throw Object.assign(new Error('Jadwal peminjaman tidak valid. Gunakan tanggal YYYY-MM-DD yang benar dan tanggal kembali harus setelah tanggal mulai.'), { statusCode: 400 });
    }

    // Authoritative Collision Check: Strictly per-asset on confirmed reservations (approved / borrowed)
    // Different assets (e.g. laptop IT + vehicle GA) can be borrowed concurrently by the same user with zero conflict.
    const conflicting = db.loans.find(l => {
      if (l.asset_id !== asset.id) return false;
      if (!['approved', 'borrowed'].includes(l.status)) return false;

      const existingStart = parseLoanDateTimestamp(l.start_date);
      const existingDue = parseLoanDateTimestamp(l.due_date);

      return start < existingDue && due > existingStart;
    });

    if (conflicting) {
      throw Object.assign(new Error(`Tabrakan Jadwal! Aset "${asset.name}" (${asset.asset_number}) sudah dipinjam / disetujui pada periode tersebut (${conflicting.start_date.split('T')[0]} s/d ${conflicting.due_date.split('T')[0]}).`), { statusCode: 409 });
    }

    const loanNumber = AssetNumberingEngine.generateLoanNumber();
    const newLoan: ServerLoan = {
      id: `LOAN-${randomUUID()}`,
      loan_number: loanNumber,
      asset_id: asset.id,
      asset_name: asset.name,
      asset_number: asset.asset_number,
      owner_division: asset.owner_division,
      borrower_id: borrower.id,
      borrower_name: borrower.name,
      borrower_department: borrower.department,
      borrower_phone: borrowerPhone,
      purpose: payload.purpose.trim(),
      start_date: new Date(start).toISOString(),
      due_date: new Date(due).toISOString(),
      status: 'pending_approval',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    db.loans.unshift(newLoan);

    // Dispatch attention notification to owner division
    this.notify({
      recipient_role: asset.owner_division,
      recipient_division: asset.owner_division,
      title: `Permohonan Pinjaman Baru: ${loanNumber}`,
      message: `${borrower.name} (${borrower.department}) mengajukan pinjaman ${asset.name} (${asset.asset_number}). Persetujuan dibutuhkan dari Divisi ${asset.owner_division}.`,
      severity: 'action_required',
      category: 'loan',
      link_type: 'loan',
      link_id: newLoan.id,
    });

    this.recordAudit('LOAN_REQUESTED', 'Loans', `Mengajukan pinjaman ${loanNumber} untuk aset ${asset.name} (${asset.asset_number}) [Approver: Divisi ${asset.owner_division}]`, actor, newLoan.id, false);

    return newLoan;
  }

  /**
   * Loan Approval by Authoritative Division
   */
  static approveLoan(loanId: string, actor: ServerUser): ServerLoan {
    const loan = db.loans.find(l => l.id === loanId);
    if (!loan) throw new Error('Data pinjaman tidak ditemukan');

    if (!this.canOperateLoan(loan, actor, 'loans.approve')) {
      throw Object.assign(new Error('Akses ditolak: hanya pengguna dengan permission approve dan scope owner aset yang sesuai atau Super Admin yang dapat menyetujui pinjaman.'), { statusCode: 403 });
    }

    // Separation of duties: an operational custodian cannot approve their own
    // request. Superadmin remains the explicit global break-glass authority.
    if (loan.borrower_id === actor.id && !isSuperadminActor(actor)) {
      this.recordAudit('LOAN_APPROVAL_DENIED', 'Loans', `Ditolak: pemohon ${actor.name} tidak boleh menyetujui pinjamannya sendiri (${loan.loan_number})`, actor, loan.id);
      throw Object.assign(new Error('Akses ditolak: pemohon tidak boleh menyetujui pinjaman miliknya sendiri.'), { statusCode: 403 });
    }

    // Approval is a one-way transition from pending_approval only.
    // Prevent re-approving completed/rejected loans after an asset is returned.
    if (loan.status !== 'pending_approval') {
      throw Object.assign(new Error('Hanya pengajuan berstatus menunggu persetujuan yang dapat disetujui (status saat ini: ' + loan.status + ').'), { statusCode: 409 });
    }

    // A stale asset snapshot must never allow a second approval while the
    // same physical unit is still out with another borrower.
    const outstandingBorrowedLoan = db.loans.find(existing =>
      existing.id !== loan.id
      && existing.asset_id === loan.asset_id
      && ['active', 'borrowed', 'overdue'].includes(String(existing.status))
    );
    if (outstandingBorrowedLoan) {
      throw Object.assign(new Error('Aset masih dipinjam dan belum dikembalikan melalui pinjaman ' + outstandingBorrowedLoan.loan_number + '.'), { statusCode: 409 });
    }

    // Revalidate the authoritative asset relation at approval time.
    const asset = db.assets.find(a => a.id === loan.asset_id);
    if (!asset || !asset.is_loanable || asset.status !== 'available') {
      throw Object.assign(new Error('Aset sudah tidak tersedia atau relasinya tidak valid. Permohonan tidak dapat disetujui.'), { statusCode: 409 });
    }

    // Re-verify no collision with other ALREADY APPROVED / BORROWED loans for THIS specific asset
    const start = parseLoanDateTimestamp(loan.start_date);
    const due = parseLoanDateTimestamp(loan.due_date);
    const conflicting = db.loans.find(l => {
      if (l.id === loan.id) return false;
      if (l.asset_id !== loan.asset_id) return false;
      if (!['approved', 'borrowed'].includes(l.status)) return false;

      const existingStart = parseLoanDateTimestamp(l.start_date);
      const existingDue = parseLoanDateTimestamp(l.due_date);

      return start < existingDue && due > existingStart;
    });

    if (conflicting) {
      throw Object.assign(new Error(`Tidak dapat disetujui: Tabrakan jadwal dengan peminjaman ${conflicting.loan_number} (${conflicting.borrower_name}) yang telah disetujui untuk aset ini.`), { statusCode: 409 });
    }

    loan.status = 'approved';
    loan.approver_id = actor.id;
    loan.approver_name = actor.name;
    loan.approved_at = new Date().toISOString();
    loan.updated_at = new Date().toISOString();

    // Mark the already-validated asset as reserved.
    asset.status = 'reserved';

    this.recordAudit('LOAN_APPROVED', 'Loans', `Menyetujui pinjaman ${loan.loan_number} (${loan.asset_name}) oleh ${actor.name} (${actor.role})`, actor, loan.id, false);

    this.notify({
      recipient_user_id: loan.borrower_id,
      title: `Pinjaman Disetujui: ${loan.loan_number}`,
      message: `Permohonan pinjaman ${loan.asset_name} telah disetujui oleh Divisi ${loan.owner_division} (${actor.name}). Siap untuk serah terima barang.`,
      severity: 'success',
      category: 'loan',
      link_type: 'loan',
      link_id: loan.id,
    });

    return loan;
  }

  /**
   * Loan Rejection (Owner-division authority, mirrors approveLoan)
   */
  static rejectLoan(loanId: string, reason: string, actor: ServerUser): ServerLoan {
    const loan = db.loans.find(l => l.id === loanId);
    if (!loan) throw new Error('Data pinjaman tidak ditemukan');

    // Authorize before revealing workflow state to callers who know a loan ID.
    if (!this.canOperateLoan(loan, actor, 'loans.reject')) {
      this.recordAudit('LOAN_REJECT_DENIED', 'Loans', `Ditolak: ${actor.name} (${actor.role}) tidak memiliki permission reject dan scope owner aset untuk pinjaman ${loan.loan_number}`, actor, loan.id);
      throw Object.assign(new Error('Akses ditolak: hanya pengguna dengan permission reject dan scope owner aset yang sesuai atau Super Admin yang dapat menolak pinjaman.'), { statusCode: 403 });
    }

    if (loan.status !== 'pending_approval') {
      throw Object.assign(new Error('Hanya pinjaman berstatus menunggu persetujuan yang dapat ditolak.'), { statusCode: 409 });
    }

    if (reason !== undefined && (typeof reason !== 'string' || reason.includes('\u0000') || reason.trim().length > 1000)) {
      throw Object.assign(new Error('Alasan penolakan tidak valid (maksimal 1.000 karakter).'), { statusCode: 400 });
    }

    loan.status = 'rejected';
    loan.rejection_reason = typeof reason === 'string' && reason.trim()
      ? reason.trim()
      : 'Ditolak oleh divisi pemilik aset';
    loan.updated_at = new Date().toISOString();

    this.recordAudit('LOAN_REJECTED', 'Loans', `Menolak pinjaman ${loan.loan_number} (${loan.asset_name}) — ${loan.rejection_reason}`, actor, loan.id, false);

    this.notify({
      recipient_user_id: loan.borrower_id,
      title: `Pinjaman Ditolak: ${loan.loan_number}`,
      message: `Permohonan pinjaman ${loan.asset_name} ditolak. Alasan: ${loan.rejection_reason}`,
      severity: 'warning',
      category: 'loan',
      link_type: 'loan',
      link_id: loan.id,
    });

    return loan;
  }

  /**
   * Commit a loan workflow mutation as one in-memory + durable-store operation.
   * Successful audit records are included in this same write (recordAudit's
   * immediate persistence is disabled for those transitions). If PostgreSQL
   * rejects the commit, restore every affected collection before returning 503.
   */
  static async persistLoanMutation<T>(mutation: () => T): Promise<T> {
    const snapshots = {
      loans: structuredClone(db.loans),
      assets: structuredClone(db.assets),
      notifications: structuredClone(db.notifications),
      auditLogs: structuredClone(db.auditLogs),
    };
    const result = mutation();
    try {
      await persistDataStore();
      return result;
    } catch (error) {
      db.loans.splice(0, db.loans.length, ...snapshots.loans);
      db.assets.splice(0, db.assets.length, ...snapshots.assets);
      db.notifications.splice(0, db.notifications.length, ...snapshots.notifications);
      db.auditLogs.splice(0, db.auditLogs.length, ...snapshots.auditLogs);
      throw error;
    }
  }

  /**
   * Loan custody authority follows dynamic RBAC: Super Admin is global; every
   * other actor needs the operation permission and an explicit matching owner
   * scope for the Loans module. Physical site and employee office do not grant access.
   */
  static canOperateLoan(loan: ServerLoan, actor: ServerUser, permissionKey: 'loans.approve' | 'loans.reject' | 'loans.handover' | 'loans.return' = 'loans.handover'): boolean {
    if (isReadOnlyActor(actor)) return false;
    if (isSuperadminActor(actor)) return true;

    // Loan authority follows the asset's actual owner domain, not its
    // physical site or the employee's work location.
    const owner = String(loan.owner_division || '').trim().toUpperCase();
    if (!owner) return false;

    if (isPostgresPersistenceActive()) {
      return hasRbacPermission(String(actor.id), permissionKey)
        && hasRbacScope(String(actor.id), 'division', owner, 'loans');
    }
    // File-store has no database-backed scope catalogue. Isolated fixtures may
    // supply explicit permission + owner-scope snapshots; role labels and role
    // keys alone never grant custody authority.
    const permissionKeys = Array.isArray(actor.permission_keys) ? actor.permission_keys : [];
    return (permissionKeys.includes('*') || permissionKeys.includes(permissionKey))
      && hasActorRbacScope(actor, 'division', owner, 'loans');
  }

  /**
   * Loan Handover Execution (Fisik diserahkan)
   *
   * SECURITY: authorization and the state transition are enforced server-side
   * (403 / 409). Knowing a loan ID grants no authority; denied attempts are
   * recorded in the existing audit trail.
   */
  static handoverLoan(loanId: string, handoverNotes: string, actor: ServerUser): ServerLoan {
    if (handoverNotes !== undefined && (typeof handoverNotes !== 'string' || handoverNotes.includes('\u0000') || handoverNotes.length > 2000)) {
      throw Object.assign(new Error('Catatan serah terima harus berupa teks tanpa NUL dan maksimal 2.000 karakter.'), { statusCode: 400 });
    }
    const loan = db.loans.find(l => l.id === loanId);
    if (!loan) throw new Error('Data pinjaman tidak ditemukan');

    // Authorization is enforced by the operation permission and matching owner scope.
    if (!this.canOperateLoan(loan, actor, 'loans.handover')) {
      this.recordAudit('LOAN_HANDOVER_DENIED', 'Loans', `Ditolak: ${actor.name} (${actor.role}) bukan penanggung jawab divisi ${loan.owner_division} untuk pinjaman ${loan.loan_number}`, actor, loan.id);
      throw Object.assign(new Error('Akses ditolak: Hanya penanggung jawab divisi pemilik aset atau Admin GABAH yang berwenang melakukan serah terima.'), { statusCode: 403 });
    }

    // State transition: only an approved reservation can be handed over.
    // Blocks handover from pending_approval and double handover of an already borrowed loan.
    if (loan.status !== 'approved') {
      this.recordAudit('LOAN_HANDOVER_INVALID_STATE', 'Loans', `Ditolak: serah terima pinjaman ${loan.loan_number} dari status "${loan.status}" bukan transisi valid`, actor, loan.id);
      throw Object.assign(new Error(`Serah terima hanya dapat dilakukan pada pinjaman berstatus "approved" (status saat ini: "${loan.status}"). Pinjaman yang sudah diserahkan tidak dapat diserahkan ulang.`), { statusCode: 409 });
    }

    const asset = db.assets.find(a => a.id === loan.asset_id);
    if (!asset || !asset.is_loanable || asset.status !== 'reserved') {
      throw Object.assign(new Error('Aset tidak ditemukan atau statusnya bukan reserved. Serah terima dibatalkan.'), { statusCode: 409 });
    }

    loan.status = 'borrowed';
    loan.handover_by_id = actor.id;
    loan.handover_at = new Date().toISOString();
    loan.handover_notes = handoverNotes || 'Unit diserahkan dalam kondisi baik.';
    loan.updated_at = new Date().toISOString();

    asset.status = 'assigned';

    this.recordAudit('LOAN_HANDOVER', 'Loans', `Serah terima fisik pinjaman ${loan.loan_number} ke ${loan.borrower_name}`, actor, loan.id, false);

    return loan;
  }

  /**
   * Loan Return & Inspection
   *
   * SECURITY: authorization and the state transition are enforced server-side
   * (403 / 409). The borrower may return their OWN borrowed loan (existing
   * "Portal Aset Saya" flow); anyone else needs owner-division custody or
   * Admin GABAH. Denied attempts are recorded in the existing audit trail.
   */
  static returnLoan(loanId: string, condition: 'good' | 'fair' | 'poor' | 'broken' | 'excellent' | 'damaged', returnNotes: string, actor: ServerUser): ServerLoan {
    if (returnNotes !== undefined && (typeof returnNotes !== 'string' || returnNotes.includes('\u0000') || returnNotes.length > 2000)) {
      throw Object.assign(new Error('Catatan pengembalian harus berupa teks tanpa NUL dan maksimal 2.000 karakter.'), { statusCode: 400 });
    }
    if (isReadOnlyActor(actor)) {
      throw Object.assign(new Error('Akses ditolak: akun ini memiliki kebijakan read-only.'), { statusCode: 403 });
    }
    const loan = db.loans.find(l => l.id === loanId);
    if (!loan) throw new Error('Data pinjaman tidak ditemukan');

    // Authorization: owner-division custodian, Admin GABAH, or the borrower
    // returning their own loan (user A can never touch user B's loan).
    const isBorrower = loan.borrower_id === actor.id;
    if (!isBorrower && !this.canOperateLoan(loan, actor, 'loans.return')) {
      this.recordAudit('LOAN_RETURN_DENIED', 'Loans', `Ditolak: ${actor.name} (${actor.role}) bukan peminjam maupun penanggung jawab divisi ${loan.owner_division} untuk pinjaman ${loan.loan_number}`, actor, loan.id);
      throw Object.assign(new Error('Akses ditolak: Hanya peminjam, penanggung jawab divisi pemilik aset, atau Admin GABAH yang berwenang mengembalikan pinjaman ini.'), { statusCode: 403 });
    }

    // State transition: a physically handed-over unit remains returnable
    // after its due date. Legacy/explicit overdue records must follow the same
    // inspection and custody-release path as borrowed records.
    if (!['borrowed', 'overdue'].includes(loan.status)) {
      this.recordAudit('LOAN_RETURN_INVALID_STATE', 'Loans', `Ditolak: pengembalian pinjaman ${loan.loan_number} dari status "${loan.status}" bukan transisi valid`, actor, loan.id);
      throw Object.assign(new Error(`Pengembalian hanya dapat dilakukan pada pinjaman berstatus "borrowed" atau "overdue" (status saat ini: "${loan.status}"). Pinjaman yang sudah dikembalikan tidak dapat dikembalikan ulang.`), { statusCode: 409 });
    }

    const allowedConditions = ['good', 'fair', 'poor', 'broken', 'excellent', 'damaged'] as const;
    if (!allowedConditions.includes(condition as any)) {
      throw Object.assign(new Error(`Kondisi pengembalian "${condition}" tidak valid. Pilihan: ${allowedConditions.join(', ')}.`), { statusCode: 400 });
    }

    const asset = db.assets.find(a => a.id === loan.asset_id);
    if (!asset || asset.status !== 'assigned') {
      throw Object.assign(new Error('Aset tidak ditemukan atau statusnya bukan assigned. Pengembalian belum dapat diproses.'), { statusCode: 409 });
    }

    loan.status = 'returned';
    loan.actual_returned_at = new Date().toISOString();
    loan.return_condition = condition;
    loan.return_inspected_by_id = actor.id;
    loan.updated_at = new Date().toISOString();

    asset.status = (condition === 'broken' || condition === 'damaged' || condition === 'poor') ? 'damaged' : 'available';
    asset.condition = condition;
    // Preserve the recorded physical location. Returning a loan changes custody/status,
    // not the asset's site; a real relocation must use the asset-mutation workflow.

    this.recordAudit('LOAN_RETURNED', 'Loans', `Pengembalian pinjaman ${loan.loan_number}. Kondisi: ${condition}. Catatan: ${returnNotes}`, actor, loan.id, false);

    return loan;
  }

  /**
   * Dashboard Attention Center Query (Dynamic computation of pending/critical actions)
   */
  static getAttentionCenter(user: ServerUser) {
    const now = Date.now();
    const items: Array<{
      id: string;
      type: 'loan_pending' | 'loan_overdue' | 'warranty_expiring' | 'unmatched_reconciliation';
      title: string;
      description: string;
      severity: 'critical' | 'action_required' | 'warning';
      link_type: 'loan' | 'asset' | 'reconciliation';
      link_id: string;
      meta?: any;
    }> = [];

    // 2. Loans Pending Approval for this user's division
    for (const l of db.loans) {
      if (l.status === 'pending_approval') {
        items.push({
          id: `ATT-LOAN-PENDING-${l.id}`,
          type: 'loan_pending',
          title: `Menunggu Persetujuan: ${l.loan_number}`,
          description: `${l.borrower_name} meminjam ${l.asset_name} (${l.owner_division}) untuk keperluan: "${l.purpose}".`,
          severity: 'action_required',
          link_type: 'loan',
          link_id: l.id,
        });
      }

      // Check Overdue Loans
      if (l.status === 'borrowed') {
        const due = new Date(l.due_date).getTime();
        if (now > due) {
          items.push({
            id: `ATT-LOAN-OVERDUE-${l.id}`,
            type: 'loan_overdue',
            title: `Pinjaman Jatuh Tempo: ${l.loan_number}`,
            description: `Peminjaman aset ${l.asset_number} oleh ${l.borrower_name} telah melewati jadwal pengembalian.`,
            severity: 'critical',
            link_type: 'loan',
            link_id: l.id,
          });
        }
      }
    }

    // 3. Warranty Expiring within 30 days
    for (const a of db.assets) {
      if (a.warranty_until && a.status !== 'disposed') {
        const warrantyDate = new Date(a.warranty_until).getTime();
        const daysLeft = (warrantyDate - now) / (24 * 3600 * 1000);
        if (daysLeft >= 0 && daysLeft <= 30) {
          items.push({
            id: `ATT-WTY-${a.id}`,
            type: 'warranty_expiring',
            title: `Garansi / Lisensi Segera Berakhir: ${a.asset_number}`,
            description: `${a.name} (${a.brand}) masa garansi/lisensi berakhir dalam ${Math.ceil(daysLeft)} hari (${a.warranty_until}).`,
            severity: 'warning',
            link_type: 'asset',
            link_id: a.id,
          });
        }
      }
    }

    return items;
  }

  /**
   * Accurate ERP Reconciliation Query
   */
  static getReconciliationData(assets: ServerAsset[] = db.assets) {
    const totalAssets = assets.length;
    const matched = assets.filter(a => a.corporate_asset_number && a.corporate_asset_number.trim().length > 0);
    const unmatched = assets.filter(a => !a.corporate_asset_number || a.corporate_asset_number.trim().length === 0);

    return {
      stats: {
        total_gabah_assets: totalAssets,
        matched_count: matched.length,
        unmatched_count: unmatched.length,
        reconciliation_percentage: totalAssets > 0 ? Math.round((matched.length / totalAssets) * 100) : 100,
      },
      items: assets.map(a => ({
        id: a.id,
        asset_number: a.asset_number,
        corporate_asset_number: a.corporate_asset_number || null,
        name: a.name,
        category_code: a.category_code,
        owner_division: a.owner_division,
        location: a.location,
        status: a.status,
        match_status: a.corporate_asset_number ? 'matched' : 'unmatched',
      })),
    };
  }


}
