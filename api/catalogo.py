"""API Python de referencia compatible con /api/catalogo del prototipo.

Ejecutar desde la raíz: python api/catalogo.py
Escucha solo en localhost salvo configuración explícita de BIND_HOST.
Cloud Run debe conservar autenticación IAM al desplegar este servicio.
"""
import json
import os
from datetime import date
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

PUBLIC = Path(__file__).resolve().parents[1] / 'public'

class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        url = urlparse(self.path)
        if url.path != '/api/catalogo':
            if not url.path.startswith('/j2-data/'):
                return self.send_error(404)
            return super().do_GET()
        params = parse_qs(url.query, keep_blank_values=True)
        if params.get('reservoir_id', ['amani'])[0] != 'amani':
            return self.reply({'error': 'Embalse no disponible.'}, 404)
        try:
            start = params.get('date_from', [None])[0]
            end = params.get('date_to', [None])[0]
            for value in (start, end):
                if value is not None and date.fromisoformat(value).isoformat() != value:
                    raise ValueError()
            cloud = float(params.get('max_cloud_cover', ['100'])[0])
            if not 0 <= cloud <= 100 or start and end and start > end:
                raise ValueError()
        except (ValueError, TypeError):
            return self.reply({'error': 'Filtros inválidos.'}, 400)
        data = json.loads((PUBLIC / 'j2-data/catalog.json').read_text())
        data['scenes'] = sorted([s for s in data['scenes'] if (not start or s['acquired_at'][:10] >= start) and (not end or s['acquired_at'][:10] <= end) and s['cloud_cover_pct'] <= cloud], key=lambda s:s['acquired_at'])
        data['count'] = len(data['scenes'])
        return self.reply(data)

    def reply(self, data, status=200):
        body = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'private, max-age=60')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

if __name__ == '__main__':
    server = ThreadingHTTPServer((os.getenv('BIND_HOST', '127.0.0.1'), int(os.getenv('PORT', '8080'))), partial(Handler, directory=str(PUBLIC)))
    print(f'API de referencia en http://{server.server_address[0]}:{server.server_address[1]}/api/catalogo', flush=True)
    server.serve_forever()
