# Despliegue en VM propia con HTTPS (Caddy)

## 1. Compilar el frontend estático

En `/home/aledquinteromz/crm`:

```bash
npm ci
npm run build
```

Esto genera la carpeta `dist/` lista para producción (con las variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` leídas desde `.env`).

## 2. Publicar `dist/` y configurar Caddy

1. Copia o enlaza `dist/` a `/var/www/qbo-crm/dist` (o apunta `root *` en el Caddyfile directamente al directorio `dist/`).
2. Copia `deploy/Caddyfile.example` a `/etc/caddy/Caddyfile` y reemplaza `crm.qbomodular.cl` por tu dominio real (apuntando por DNS A/AAAA a la IP pública de la VM).
3. Abre los puertos `80` y `443` en el firewall de la VM para que Caddy obtenga automáticamente el certificado TLS (Let's Encrypt).
4. Recarga Caddy:

```bash
sudo systemctl reload caddy
```

## 3. Retirar el servidor de prototipo y el túnel efímero

Una vez operativo Caddy, detén cualquier instancia previa de `tools/serve.py` y `cloudflared`:

```bash
pkill -f "tools/serve.py" || true
pkill -f "cloudflared" || true
```
