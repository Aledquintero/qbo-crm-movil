#!/usr/bin/env python3
"""Inserta las 5 tareas de prueba.

Si existe public.tasks (supabase/tasks-table.sql ejecutado) escribe ahi;
si no, escribe en activities con type='tarea' (respaldo hasta crear la tabla).
Uso local con la secret key (este script NO forma parte de la web publica).
"""
import json
import pathlib
import urllib.error
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
cfg = json.loads((ROOT / ".supabase.local.json").read_text())
BASE = cfg["url"]
KEY = cfg["secretKey"]

TASKS = [
    {"id": "TARTEST1", "name": "Confirmar medidas en sitio (cocina)", "status": "todo", "priority": "high",
     "due_date": "2026-12-05", "due_label": "5 dic", "project_id": "PRYTEST1", "contact_id": "CONTEST1", "ord": 1},
    {"id": "TARTEST2", "name": "Enviar diseño del clóset", "status": "progress", "priority": "normal",
     "due_date": "2026-12-07", "due_label": "Mañana", "project_id": "PRYTEST2", "contact_id": "CONTEST2", "ord": 2},
    {"id": "TARTEST3", "name": "Comprar herrajes de prueba", "status": "todo", "priority": "normal",
     "due_date": "2026-12-10", "due_label": "10 dic", "project_id": "PRYTEST1", "contact_id": "CONTEST1", "ord": 3},
    {"id": "TARTEST4", "name": "Agendar visita oficina", "status": "todo", "priority": "low",
     "due_date": "2026-12-15", "due_label": "15 dic", "project_id": "PRYTEST3", "contact_id": "CONTEST3", "ord": 4},
    {"id": "TARTEST5", "name": "Revisar anticipo del clóset", "status": "complete", "priority": "normal",
     "due_date": "2026-12-06", "due_label": "Hoy", "project_id": "PRYTEST2", "contact_id": "CONTEST2", "ord": 5},
]


def post(path, rows):
    req = urllib.request.Request(
        BASE + "/rest/v1/" + path,
        data=json.dumps(rows).encode(),
        headers={
            "apikey": KEY,
            "Authorization": "Bearer " + KEY,
            "Content-Type": "application/json",
            "Prefer": "return=representation,resolution=merge-duplicates",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.status, json.loads(resp.read().decode())


try:
    rows = [{k: v for k, v in t.items() if k != "contact_id"} | {"description": "", "assignees": []} for t in TASKS]
    st, created = post("tasks", rows)
    print(f"OK tasks {st}: {len(created)} tareas")
except urllib.error.HTTPError as e:
    if e.code != 404:
        raise
    acts = [
        {
            "id": f"ACTTEST{i}",
            "contact_id": t["contact_id"],
            "project_id": t["project_id"],
            "type": "tarea",
            "body": json.dumps({
                "id": t["id"], "name": t["name"], "status": t["status"], "priority": t["priority"],
                "dueISO": t["due_date"], "due": t["due_label"], "projectId": t["project_id"],
            }),
        }
        for i, t in enumerate(TASKS, 1)
    ]
    st, created = post("activities", acts)
    print(f"Tabla tasks aun no existe; respaldo en activities {st}: {len(created)} tareas")
