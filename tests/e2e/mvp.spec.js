import { test, expect } from '@playwright/test';

const RUN_ID = Date.now().toString(36);
const TINY_PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');
// 1x1 PNG valid image
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

async function loginAs(page, username, password) {
  await page.fill('#loginUser', username);
  await page.fill('#loginPass', password);
  await page.click('form[data-submit="login"] button[type="submit"]');
  await page.waitForSelector('[data-screen="home"]');
}

test.describe('Qbo Modular CRM MVP E2E', () => {
  test('Full MVP persistence, roles, storage & zero runtime errors', async ({ page }) => {
    const consoleErrors = [];
    const pageErrors = [];
    const badResponses = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('response', (res) => {
      if (res.status() >= 400) {
        badResponses.push(`${res.status()} ${res.url()}`);
      }
    });

    await page.goto('/');

    // 1. Login fallido
    await page.fill('#loginUser', 'admin');
    await page.fill('#loginPass', 'wrongpass');
    await page.click('form[data-submit="login"] button[type="submit"]');
    await expect(page.locator('.form-error')).toBeVisible();

    // 2. Login exitoso como admin
    await loginAs(page, 'admin', 'qbo2026');

    // 3. Crear usuarios de prueba para ventas y produccion en Ajustes -> Equipo
    await page.click('[data-act="tab:settings"]');
    await expect(page.locator('[data-screen="settings"]')).toBeVisible();

    const ventasUser = `ventas_${RUN_ID}`;
    const prodUser = `prod_${RUN_ID}`;

    await page.click('[data-act="open-sheet:user-form"]');
    await page.fill('#ufName', 'Vendedor Test');
    await page.fill('#ufUsername', ventasUser);
    await page.fill('#ufPassword', 'pass123');
    await page.selectOption('#ufRole', 'ventas');
    await page.click('form[data-submit="save-user"] button[type="submit"]');
    await expect(page.getByText(`@${ventasUser}`)).toBeVisible();

    await page.click('[data-act="open-sheet:user-form"]');
    await page.fill('#ufName', 'Produccion Test');
    await page.fill('#ufUsername', prodUser);
    await page.fill('#ufPassword', 'pass123');
    await page.selectOption('#ufRole', 'produccion');
    await page.click('form[data-submit="save-user"] button[type="submit"]');
    await expect(page.getByText(`@${prodUser}`)).toBeVisible();

    // 4. Admin: Editor de etapas (crear etapa y reordenar)
    await page.click('[data-act="go:stages"]');
    await expect(page.locator('[data-screen="stages"]')).toBeVisible();
    const customStageName = `Control_${RUN_ID}`;
    await page.fill('#newStageName', customStageName);
    await page.click('form[data-submit="add-stage"] button[type="submit"]');
    await expect(page.locator(`input[value="${customStageName}"]`)).toBeVisible();

    // 5. Crear y editar contacto -> persiste tras recargar
    await page.click('[data-act="back"]');
    await page.click('[data-act="tab:contacts"]');
    await page.click('[data-act="open-sheet:contact-form"]');
    const contactName = `Camila_${RUN_ID}`;
    await page.fill('#cfName', contactName);
    await page.fill('#cfSurname', 'Rojas');
    await page.fill('#cfPhone', '+56912345678');
    await page.fill('#cfRut', '12.345.678-5');
    await page.click('form[data-submit="save-contact"] button[type="submit"]');
    await expect(page.getByText(`${contactName} Rojas`)).toBeVisible();

    await page.click(`text=${contactName} Rojas`);
    await page.click(`[data-act^="edit-contact:"]`);
    await page.fill('#cfCompany', 'Arquitectura Sur');
    await page.click('form[data-submit="save-contact"] button[type="submit"]');
    await expect(page.getByText('Arquitectura Sur')).toBeVisible();

    await page.reload();
    await page.click('[data-act="tab:contacts"]');
    await expect(page.getByText(`${contactName} Rojas`)).toBeVisible();

    // 6. Crear proyecto y moverlo en Kanban -> persiste tras recargar y genera notificación
    await page.click('[data-act="tab:projects"]');
    await page.click('[data-act="open-sheet:project-form"]');
    const projectName = `Cocina_${RUN_ID}`;
    await page.fill('#pfName', projectName);
    await page.fill('#pfAddress', 'Av. Apoquindo 4500');
    await page.click('form[data-submit="save-project"] button[type="submit"]');
    await expect(page.getByText(projectName)).toBeVisible();

    await page.click('[data-act="tab:kanban"]');
    const moveSelect = page.locator('.kanban-card', { hasText: projectName }).locator('select[data-move-project]');
    await moveSelect.selectOption('diseno');
    await page.waitForTimeout(400);

    await page.reload();
    await page.click('[data-act="tab:kanban"]');
    const movedVal = await page.locator('.kanban-card', { hasText: projectName }).locator('select[data-move-project]').inputValue();
    expect(movedVal).toBe('diseno');

    // 7. Abrir proyecto -> Ficha técnica + Pizarra + Fotos + 3D + Cotización + Contrato
    await page.locator('.kanban-card', { hasText: projectName }).locator('.kanban-title').click();
    await expect(page.locator('[data-screen="project"]')).toBeVisible();

    // Ficha técnica
    await page.click('[data-act^="go:ficha:"]');
    await page.fill('#ffTipo', 'Cocina Modular');
    await page.fill('#ffSurface', '16 m2');
    await page.fill('#ffMelaminas', 'Roble Kendal, Blanco Polar');
    await page.click('form[data-submit="save-ficha"] button[type="submit"]');
    await page.click('[data-act="back"]');

    // Foto terminada
    await page.click('[data-act^="open-sheet:photo-form:"]');
    await page.fill('#phCaption', 'Vista isla');
    await page.setInputFiles('#phFile', { name: 'foto.png', mimeType: 'image/png', buffer: TINY_PNG });
    await page.click('form[data-submit="save-photo"] button[type="submit"]');
    await expect(page.locator('img[alt="Vista isla"]')).toBeVisible({ timeout: 15000 });

    // Diseño 3D
    await page.click('[data-act^="go:design3d:"]');
    await page.click('[data-act^="open-sheet:design-form:"]');
    await page.fill('#dfTitle', 'Render v1');
    await page.setInputFiles('#dfFile', { name: 'render.pdf', mimeType: 'application/pdf', buffer: TINY_PDF });
    await page.click('form[data-submit="save-design"] button[type="submit"]');
    await expect(page.getByText('Render v1')).toBeVisible({ timeout: 15000 });
    await page.click('[data-act="back"]');

    // Pizarra
    await page.click('[data-act="proj-tab:pizarra"]');
    await page.locator('#boardEditor').fill('Notas importantes de obra');
    await page.click('[data-act^="save-board:"]');
    await page.waitForTimeout(300);

    // Comercial: Cotización con IVA 19% + PDF + Contrato PDF
    await page.click('[data-act="proj-tab:comercial"]');
    await page.click('[data-act^="open-sheet:quote-form:"]');
    await page.fill('#qfNumero', `COT-${RUN_ID}`);
    await page.fill('#qfConcepto', 'Muebles Cocina');
    await page.fill('#qfNeto', '1000000');
    await page.selectOption('#qfEstado', 'aprobada');
    await page.setInputFiles('#qfFile', { name: 'cotizacion.pdf', mimeType: 'application/pdf', buffer: TINY_PDF });
    await page.click('form[data-submit="save-quote"] button[type="submit"]');
    await expect(page.getByText('$1.190.000').first()).toBeVisible({ timeout: 15000 });

    await page.click('[data-act^="open-sheet:contract-form:"]');
    await page.fill('#ctfTitle', 'Contrato Firmado');
    await page.setInputFiles('#ctfFile', { name: 'contrato.pdf', mimeType: 'application/pdf', buffer: TINY_PDF });
    await page.click('form[data-submit="save-contract"] button[type="submit"]');
    await expect(page.getByText('Contrato Firmado')).toBeVisible({ timeout: 15000 });

    // Limpiar snapshot de localStorage y recargar -> todo persiste desde BD
    await page.evaluate(() => localStorage.removeItem('qboDbSnapshotV1'));
    await page.reload();
    await page.click('[data-act="tab:projects"]');
    await page.click(`text=${projectName}`);
    await page.click('[data-act^="go:ficha:"]');
    await expect(page.locator('#ffTipo')).toHaveValue('Cocina Modular');
    await page.click('[data-act="back"]');
    await page.click('[data-act="proj-tab:pizarra"]');
    await expect(page.locator('#boardEditor')).toContainText('Notas importantes de obra');
    await page.click('[data-act="proj-tab:comercial"]');
    await expect(page.getByText('$1.190.000').first()).toBeVisible();
    await expect(page.getByText('Contrato Firmado')).toBeVisible();

    // 8. Crear y completar tarea -> persiste tras recargar
    await page.click('[data-act="toggle-speed"]');
    await page.click('[data-act="open-sheet:task-form"]');
    const taskName = `Rectificar_${RUN_ID}`;
    await page.fill('#tfName', taskName);
    await page.click('form[data-submit="save-task"] button[type="submit"]');
    await page.click('[data-act="tab:home"]');
    await expect(page.getByText(taskName)).toBeVisible();

    await page.locator('.list-row', { hasText: taskName }).locator('[data-act^="toggle-task:"]').click();
    await expect(page.locator('#qbo-toast')).toContainText('Tarea completada');
    await page.reload();
    await page.click('[data-act="home-task-filter:completada"]');
    await expect(page.getByText(taskName)).toBeVisible();

    // 9. Archivar notificación -> desaparece de Inicio y aparece en Archivadas
    const notifTitle = `Cambio de etapa: ${projectName}`;
    await expect(page.getByText(notifTitle)).toBeVisible();
    await page.locator('.notif-card', { hasText: notifTitle }).locator('[data-act^="archive-notif:"]').click();
    await expect(page.locator('.notif-card', { hasText: notifTitle })).toHaveCount(0);
    await page.reload();
    await expect(page.locator('.notif-card', { hasText: notifTitle })).toHaveCount(0);
    await page.click('[data-act="go:archive"]');
    await expect(page.getByText(notifTitle)).toBeVisible();

    // 10. Verificar rol ventas
    await page.click('[data-act="back"]');
    await page.click('[data-act="tab:settings"]');
    await page.click('[data-act="logout"]');
    await loginAs(page, ventasUser, 'pass123');
    await page.click('[data-act="tab:settings"]');
    await expect(page.locator('[data-act="go:stages"]')).toHaveCount(0);
    await expect(page.locator('[data-act="open-sheet:user-form"]')).toHaveCount(0);
    await page.click('[data-act="tab:projects"]');
    await page.click(`text=${projectName}`);
    await expect(page.locator('[data-act^="ask-delete-project:"]')).toHaveCount(0);
    await expect(page.locator('[data-act="proj-tab:comercial"]')).toBeVisible();

    // 11. Verificar rol produccion (cero acceso a Comercial, $, etapas, usuarios)
    await page.click('[data-act="tab:settings"]');
    await page.click('[data-act="logout"]');
    await loginAs(page, prodUser, 'pass123');
    await page.click('[data-act="tab:projects"]');
    await page.click(`text=${projectName}`);
    await expect(page.locator('[data-act="proj-tab:comercial"]')).toHaveCount(0);
    const bodyText = await page.locator('#app').innerText();
    expect(bodyText).not.toContain('$1.190.000');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(badResponses).toEqual([]);
  });
});
