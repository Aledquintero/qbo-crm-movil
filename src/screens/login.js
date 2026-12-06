import { esc } from '../lib/sanitize.js';

export function screenLogin(errorMsg = '') {
  return `
    <div class="screen anim-in" data-screen="login">
      <div class="scroll" style="padding:24px 22px">
        <div class="login-brand">
          <img src="./icons/icon.svg" alt="Qbo Modular" class="login-logo" />
          <div class="login-title">Qbo Modular CRM</div>
          <div class="login-sub">Gestión de proyectos de mobiliario a medida</div>
        </div>
        <form id="loginForm" class="create-form" data-submit="login">
          <div class="form-field">
            <label class="form-label" for="loginUser">Usuario</label>
            <input class="text-input" id="loginUser" name="username" autocomplete="username" required placeholder="Ingresa tu usuario" />
          </div>
          <div class="form-field">
            <label class="form-label" for="loginPass">Contraseña</label>
            <input class="text-input" id="loginPass" name="password" type="password" autocomplete="current-password" required placeholder="••••••••" />
          </div>
          ${errorMsg ? `<div class="form-error" role="alert">${esc(errorMsg)}</div>` : ''}
          <button type="submit" class="btn-primary full" style="margin-top:14px">Ingresar</button>
        </form>
      </div>
    </div>
  `;
}
