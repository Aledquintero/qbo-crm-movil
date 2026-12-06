const { test, expect } = require('@playwright/test');

test.describe.configure({ mode: 'serial' });

const SUF = process.env.QBO_E2E_SUF || ('qbo' + Date.now().toString(36));
const CONTACT_FIRST = `Camila_${SUF}`;
const CONTACT_NAME = `${CONTACT_FIRST} Rojas`;
const PROJECT = `Cocina_${SUF}`;
const QUOTE_NUM = `COT-${SUF}`;
const QUOTE_CONCEPT = `Muebles ${SUF}`;
const TASK_NAME = `Medir_${SUF}`;
const STAGE_NAME = `Control_${SUF}`;
const VENTAS_USER = `ventas_${SUF}`;
const PROD_USER = `prod_${SUF}`;
const PNG_1PX = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64');
const PDF_FAKE = Buffer.from('%PDF-1.4 fake pdf para e2e');

function futureISO(days) {
  return new Date(Date.now() + days * 864e5).toISOString().slice(0, 10);
}
function collectErrors(page) {
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`HTTP ${r.status()} ${r.url()}`); });
  return errors;
}
async function login(page, user, pass) {
  await page.goto('/');
  await page.fill('#loginUser', user);
  await page.fill('#loginPass', pass);
  await page.click('[data-act="doLogin"]');
  await expect(page.locator('[data-screen="home"]')).toBeVisible({ timeout: 20000 });
}
async function openSettings(page) {
  await page.click('[data-act="apps"]');
  await page.click('[data-act="openSettings"]');
  await expect(page.locator('[data-screen="settings"]')).toBeVisible({ timeout: 15000 });
}
async function openKanban(page) {
  await page.click('[data-act="apps"]');
  await page.click('[data-act="openApp:kanban"]');
  await expect(page.locator('[data-screen="kanban"]')).toBeVisible({ timeout: 15000 });
}
async function logout(page) {
  await openSettings(page);
  await page.click('[data-act="logout"]');
  await expect(page.locator('#loginUser')).toBeVisible({ timeout: 15000 });
}
async function openProject(page, name) {
  await page.click('[data-act="tab:projects"]');
  await page.locator('.gp-row[data-act="project"]', { hasText: name }).first().click();
  await expect(page.locator('[data-screen="project"]')).toBeVisible({ timeout: 15000 });
}
async function openProjectTab(page, idx) {
  await page.click(`[data-projtab="${idx}"]`);
  await page.waitForTimeout(700);
}
async function openSpeed(page, kind) {
  await page.click('[data-act="speed"]');
  await page.click(`[data-act="speed:${kind}"]`);
}

test('login inválido muestra error claro', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/');
  await expect(page.locator('#loginUser')).toBeVisible();
  await page.fill('#loginUser', 'admin');
  await page.fill('#loginPass', 'clave-incorrecta');
  await page.click('[data-act="doLogin"]');
  await expect(page.getByText('incorrectos')).toBeVisible({ timeout: 15000 });
  expect(errors, errors.join('\n')).toEqual([]);
});

test('flujo admin completo persiste tras recarga', async ({ page }) => {
  const errors = collectErrors(page);
  await login(page, 'admin', 'qbo2026');
  await expect(page.locator('[data-screen="home"]')).toContainText('Próximas tareas');

  /* Contacto */
  await openSpeed(page, 'contacto');
  await page.fill('#ncName', CONTACT_FIRST);
  await page.fill('#ncSurname', 'Rojas');
  await page.fill('#ncRut', '12.345.678-5');
  await page.fill('#ncPhone', '+56 9 8765 4321');
  await page.fill('#ncEmail', 'camila@ejemplo.cl');
  await page.click('[data-act="saveContact"]');
  await expect(page.locator('[data-screen="contacts"]')).toContainText(CONTACT_NAME, { timeout: 15000 });
  await page.reload();
  await expect(page.locator('[data-screen="home"]')).toBeVisible({ timeout: 20000 });
  await page.click('[data-act="tab:contacts"]');
  await expect(page.locator('[data-screen="contacts"]')).toContainText(CONTACT_NAME);

  /* Proyecto desde la ficha del contacto */
  await page.locator('.gp-row[data-act="contact"]', { hasText: CONTACT_NAME }).first().click();
  await expect(page.locator('[data-screen="contact"]')).toContainText('+56987654321');
  await page.click('[data-act="newProjectFor"]');
  await page.fill('#npName', PROJECT);
  await page.fill('#npAddress', 'Av. Prueba 123, Santiago');
  await page.click('[data-act="saveProject"]');
  await expect(page.locator('[data-screen="project"]')).toContainText(PROJECT, { timeout: 15000 });

  /* Edición tocando el campo: Enter -> confirmación -> guarda (sin botón ✏️ superior) */
  await expect(page.locator('[data-act="editProject"]')).toHaveCount(0);
  await page.click('[data-act="inlineEdit"][data-field="address"]');
  await page.fill('.ie-input', 'Calle Nueva 456, Santiago');
  await page.keyboard.press('Enter');
  await expect(page.locator('.sheet-title')).toContainText('Confirmar cambio', { timeout: 15000 });
  await page.click('[data-act="confirmFieldSave"]');
  await expect(page.locator('[data-screen="project"]')).toContainText('Calle Nueva 456', { timeout: 15000 });
  /* Detalle limpio: sin iconos de lápiz en los campos editables */
  await expect(page.locator('[data-screen="project"] [data-act="inlineEdit"] .ic')).toHaveCount(0);
  /* Pin de ubicación: abre Google Maps en la dirección del proyecto */
  const mapsPopupP = page.waitForEvent('popup', { timeout: 15000 });
  await page.locator('[data-act="openMaps"]').first().click();
  const mapsPopup = await mapsPopupP;
  await mapsPopup.waitForURL(/google\.com\/maps/, { timeout: 20000 }).catch(() => {});
  expect(mapsPopup.url()).toContain('google.com/maps');
  await mapsPopup.close();

  /* Ficha técnica */
  await page.click('[data-act="ficha"]');
  await page.click('[data-act="editFicha"]');
  await page.fill('#efSurface', '32 m²');
  await page.fill('#efMelaminas', 'Roble ahumado, Blanco');
  await page.fill('#efCubierta', 'Cuarzo');
  await page.fill('#efVisita', futureISO(2));
  await page.fill('#efInstalacion', futureISO(9));
  await page.fill('#efScope', 'Fabricación e instalación de cocina integral.');
  await page.click('[data-act="saveFicha"]');
  await expect(page.locator('[data-screen="ficha"]')).toContainText('Roble ahumado', { timeout: 15000 });
  await page.reload();
  await expect(page.locator('[data-screen="home"]')).toBeVisible({ timeout: 20000 });
  await openProject(page, PROJECT);
  await page.click('[data-act="ficha"]');
  await expect(page.locator('[data-screen="ficha"]')).toContainText('Cuarzo');
  await page.click('[data-act="back"]');

  /* Pizarra */
  await openProjectTab(page, 1);
  await page.click('#boardEdit');
  await page.keyboard.type(`Nota E2E ${SUF}`);
  await page.waitForTimeout(1800);
  await page.reload();
  await expect(page.locator('[data-screen="home"]')).toBeVisible({ timeout: 20000 });
  await openProject(page, PROJECT);
  await openProjectTab(page, 1);
  await expect(page.locator('#boardEdit')).toContainText(`Nota E2E ${SUF}`, { timeout: 15000 });
  await openProjectTab(page, 0);

  /* Foto terminada (Storage) */
  await page.setInputFiles('#photoInput', { name: 'foto.png', mimeType: 'image/png', buffer: PNG_1PX });
  await expect(page.locator('.photo-item img').first()).toBeVisible({ timeout: 20000 });
  await expect.poll(async () => page.locator('.photo-item img').first().evaluate((img) => img.naturalWidth), { timeout: 20000 }).toBeGreaterThan(0);
  await page.reload();
  await expect(page.locator('[data-screen="home"]')).toBeVisible({ timeout: 20000 });
  await openProject(page, PROJECT);
  await expect(page.locator('.photo-item img').first()).toBeVisible({ timeout: 20000 });
  await expect.poll(async () => page.locator('.photo-item img').first().evaluate((img) => img.naturalWidth), { timeout: 20000 }).toBeGreaterThan(0);

  /* Diseño 3D (Storage) */
  await page.click('[data-act="design3d"]');
  await page.setInputFiles('#designInput', { name: 'modelo.skp', mimeType: 'application/octet-stream', buffer: Buffer.from('fake-skp') });
  await expect(page.locator('[data-screen="design3d"]')).toContainText('modelo.skp', { timeout: 20000 });
  await page.click('[data-act="back"]');

  /* Comercial: cotización PDF con neto + IVA 19 % = total */
  await openProjectTab(page, 2);
  await expect(page.locator('[data-screen="project"]')).toContainText('Total cotizaciones aprobadas');
  await page.click('[data-act="addQuote"]');
  await page.fill('#eqNumero', QUOTE_NUM);
  await page.fill('#eqConcepto', QUOTE_CONCEPT);
  await page.fill('#eqNeto', '1000000');
  await expect(page.locator('#eqCalc')).toContainText('190.000');
  await page.selectOption('#eqEstado', 'aprobada');
  await page.setInputFiles('#eqFile', { name: 'cotizacion.pdf', mimeType: 'application/pdf', buffer: PDF_FAKE });
  await page.click('[data-act="saveQuoteEdit"]');
  await expect(page.locator('[data-screen="project"]')).toContainText(QUOTE_CONCEPT, { timeout: 20000 });
  await expect(page.locator('[data-screen="project"]')).toContainText('1.190.000');

  /* Contrato PDF */
  await page.setInputFiles('#contractInput', { name: 'contrato.pdf', mimeType: 'application/pdf', buffer: PDF_FAKE });
  await expect(page.locator('[data-screen="project"]')).toContainText('contrato.pdf', { timeout: 20000 });

  /* Tarea del proyecto + completar */
  await openSpeed(page, 'tarea');
  await page.fill('#ntName', TASK_NAME);
  await page.fill('#ntDue', futureISO(3));
  await page.click('[data-act="saveTask"]');
  await expect(page.locator('[data-screen="task"]')).toContainText(TASK_NAME, { timeout: 15000 });
  await page.click('[data-act="toggleTaskStatus"]');
  await expect(page.locator('[data-screen="task"]')).toContainText('COMPLETADA', { timeout: 15000 });
  await page.reload();
  await expect(page.locator('[data-screen="home"]')).toBeVisible({ timeout: 20000 });
  await page.locator('.next-row', { hasText: TASK_NAME }).first().click();
  await expect(page.locator('[data-screen="task"]')).toContainText('COMPLETADA', { timeout: 15000 });

  /* Kanban: mover de etapa (selector táctil) + notificación real */
  await openKanban(page);
  const leadCard = page.locator('section.kanban-col[data-stage="lead"] .kanban-card', { hasText: PROJECT }).first();
  await expect(leadCard).toBeVisible({ timeout: 15000 });
  await leadCard.locator('[data-act="kanbanMove"]').click();
  await page.click('[data-act="setProjectStage"][data-id="visita"]');
  await expect(page.locator('.toast.show')).toContainText('Etapa actualizada', { timeout: 15000 });
  await page.reload();
  await expect(page.locator('[data-screen="home"]')).toBeVisible({ timeout: 20000 });
  await openKanban(page);
  await expect(page.locator('section.kanban-col[data-stage="visita"] .kanban-card', { hasText: PROJECT }).first()).toBeVisible({ timeout: 15000 });

  /* Notificación real en Inicio -> archivar con swipe -> Archivadas */
  await page.click('[data-act="tab:home"]');
  const notifCard = page.locator('.cite-bigcard', { hasText: `Cambio de etapa: ${PROJECT}` }).first();
  await expect(notifCard).toBeVisible({ timeout: 20000 });

  /* Carrusel: deslizamiento horizontal entre tarjetas */
  const firstCard = page.locator('.cite-bigcard').first();
  await firstCard.scrollIntoViewIfNeeded();
  const fb = await firstCard.boundingBox();
  await page.mouse.move(fb.x + fb.width / 2, fb.y + fb.height / 2);
  await page.mouse.down();
  await page.mouse.move(fb.x + fb.width / 2 - 170, fb.y + fb.height / 2, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(800);
  const trackLeft = await page.evaluate(() => document.querySelector('#citeTrack')?.scrollLeft || 0);
  expect(trackLeft).toBeGreaterThan(40);

  await notifCard.scrollIntoViewIfNeeded();
  const box = await notifCard.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 140, { steps: 12 });
  await page.mouse.up();
  await expect(page.locator('.cite-bigcard', { hasText: `Cambio de etapa: ${PROJECT}` })).toHaveCount(0, { timeout: 15000 });
  await openSettings(page);
  await page.click('[data-act="openArchive"]');
  await expect(page.locator('[data-screen="archive"]')).toContainText(`Cambio de etapa: ${PROJECT}`, { timeout: 15000 });

  /* Complementos -> Documentos: contrato y diseño 3D aparecen en el hub */
  await page.click('[data-act="apps"]');
  await expect(page.locator('[data-act="openApp:kanban"]')).toBeVisible();
  await expect(page.locator('[data-act="openApp:docs"]')).toBeVisible();
  await page.locator('[data-act="openApp:docs"]').click();
  await expect(page.locator('[data-screen="docs"]')).toContainText('contrato.pdf', { timeout: 15000 });
  await expect(page.locator('[data-screen="docs"]')).toContainText('modelo.skp');

  /* Editor de etapas (admin) */
  await openSettings(page);
  await page.click('[data-act="openStages"]');
  await page.fill('#newStageName', STAGE_NAME);
  await page.click('[data-act="addStage"]');
  await expect(page.locator(`input[value="${STAGE_NAME}"]`)).toBeVisible({ timeout: 15000 });

  /* Equipo: crear ventas y producción */
  await openSettings(page);
  await page.click('[data-act="openTeam"]');
  await page.click('[data-act="addUser"]');
  await page.fill('#nuName', 'Ventas E2E');
  await page.fill('#nuUsername', VENTAS_USER);
  await page.fill('#nuPassword', 'ventas2026');
  await page.selectOption('#nuRole', 'ventas');
  await page.click('[data-act="saveUser"]');
  await expect(page.locator('[data-screen="team"]')).toContainText(VENTAS_USER, { timeout: 15000 });
  await page.click('[data-act="addUser"]');
  await page.fill('#nuName', 'Producción E2E');
  await page.fill('#nuUsername', PROD_USER);
  await page.fill('#nuPassword', 'prod2026');
  await page.selectOption('#nuRole', 'produccion');
  await page.click('[data-act="saveUser"]');
  await expect(page.locator('[data-screen="team"]')).toContainText(PROD_USER, { timeout: 15000 });

  /* Proyectos: actuales separados de históricos */
  await openKanban(page);
  await page.locator('.kanban-card', { hasText: PROJECT }).locator('[data-act="kanbanMove"]').click();
  await page.click('[data-act="setProjectStage"][data-id="entregado"]');
  await expect(page.locator('.toast.show')).toContainText('Etapa actualizada', { timeout: 15000 });
  await page.click('[data-act="tab:projects"]');
  await expect(page.locator('[data-screen="projects"]')).toContainText('Proyectos actuales');
  await expect(page.locator('[data-screen="projects"]')).toContainText('Históricos');
  await expect(page.locator('.proj-group[data-group="actuales"]')).not.toContainText(PROJECT);
  await expect(page.locator('.proj-group[data-group="historicos"]')).toContainText(PROJECT);

  /* Sesión persiste tras recarga */
  await page.reload();
  await expect(page.locator('[data-screen="home"]')).toBeVisible({ timeout: 20000 });

  expect(errors, errors.join('\n')).toEqual([]);
});

test('roles ventas y producción según matriz', async ({ page }) => {
  const errors = collectErrors(page);

  /* Ventas: crea contactos/proyectos/cotizaciones; sin etapas ni equipo */
  await login(page, VENTAS_USER, 'ventas2026');
  await page.click('[data-act="speed"]');
  await expect(page.locator('[data-act="speed:contacto"]')).toBeVisible();
  await page.locator('[data-act="speed:contacto"]').click();
  await expect(page.locator('#ncName')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#ncName')).toHaveCount(0);
  await openSettings(page);
  await expect(page.locator('[data-act="openStages"]')).toHaveCount(0);
  await expect(page.locator('[data-act="openTeam"]')).toHaveCount(0);
  await openProject(page, PROJECT);
  await expect(page.locator('[data-projtab="2"]')).toBeVisible();
  await expect(page.locator('[data-screen="project"]')).toContainText('1.190.000');

  /* Producción: sin Comercial, sin montos, sin crear contactos */
  await logout(page);
  await login(page, PROD_USER, 'prod2026');
  await expect(page.locator('[data-screen="home"]')).not.toContainText('1.190.000');
  await page.click('[data-act="tab:contacts"]');
  await expect(page.locator('[data-act="sheet:new-contact"]')).toHaveCount(0);
  await openSettings(page);
  await expect(page.locator('[data-act="openStages"]')).toHaveCount(0);
  await expect(page.locator('[data-act="openTeam"]')).toHaveCount(0);
  await openProject(page, PROJECT);
  await expect(page.locator('[data-projtab="2"]')).toHaveCount(0);
  await expect(page.locator('[data-screen="project"]')).not.toContainText('$');

  expect(errors, errors.join('\n')).toEqual([]);
});
