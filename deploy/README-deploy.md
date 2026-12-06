# Despliegue en VM propia con HTTPS (Caddy)

El frontend es vanilla (carpeta `web/`, sin build): basta servir esa carpeta como sitio estático.

## 1. Publicar los archivos

```bash
mkdir -p /var/www/qbo-crm/web
cp -a web/. /var/www/qbo-crm/web/
```

## 2. Configurar Caddy

1. Copia `deploy/Caddyfile.example` a `/etc/caddy/Caddyfile` y reemplaza `crm.qbomodular.cl` por tu dominio real (con DNS A/AAAA apuntando a la IP pública de la VM).
2. Abre los puertos `80` y `443` en el firewall de la VM para que Caddy obtenga automáticamente el certificado TLS (Let's Encrypt).
3. Recarga Caddy:

```bash
sudo systemctl reload caddy
```

## 3. Retirar el servidor de prototipo y el túnel efímero

Una vez operativo Caddy, detén cualquier instancia previa de `tools/serve.py` y `cloudflared`:

```bash
pkill -f "tools/serve.py" || true
pkill -f "cloudflared" || true
```
