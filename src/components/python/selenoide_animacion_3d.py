import os
import json
import numpy as np

print("Generando Animación 3D y Datos de Selenoide Tórico (Dona de 73 Toros / Xiuhmolpilli de 52 Años)...")

# ============================================================
# 1. Rutas y Diccionarios de Símbolos
# ============================================================
script_dir = os.path.dirname(os.path.abspath(__file__))
simbolos_dir = os.path.join(script_dir, '..', 'images')
output_path = os.path.join(script_dir, '..', 'data', 'selenoideData.json')

nombres_simbolos_defecto = {
    0: "flor", 1: "lagarto", 2: "viento", 3: "casa", 4: "lagartija",
    5: "serpiente", 6: "muerte", 7: "venado", 8: "conejo", 9: "agua",
    10: "perro", 11: "mono", 12: "hierba", 13: "caña", 14: "jaguar",
    15: "aguila", 16: "zopilote", 17: "movimiento", 18: "pedernal", 19: "lluvia"
}

simbolos_info = {}
for r in range(20):
    name = nombres_simbolos_defecto[r]
    simbolos_info[r] = {
        "file": f"{name}.png",
        "name": name
    }

# ============================================================
# 2. Parámetros del Selenoide Tórico (Dona de Toros)
# ============================================================
# R_macro: Radio mayor de la dona principal donde se distribuyen los 73 toros en círculo.
# r_toro: Radio del tubo de cada toro (proporción clásica de dona circular ~3.5:1 respecto a r_minor).
# r_minor: Radio menor del filamento de cada toro (lo bastante amplio para distinguir círculos de puntos).
R_macro = 24.0
r_toro = 3.0
r_minor = 0.85

TOTAL_TOROS = 73
DIAS_POR_TORO = 260
TOTAL_DIAS = TOTAL_TOROS * DIAS_POR_TORO  # 18,980 días (52 años de 365 días)
DIAS_ANIO_SOLAR = 365

def mapear_selenoide_torico(q_val, r_val, toro_idx):
    """
    Parametriza el Solenoide Tórico (Dona de 73 Toros):
    - phi: Ángulo azimutal FIJO para cada toro (0 a 72), de modo que los 260 días
           de cada toro se ubican sobre su propio anillo manteniendo la misma estructura
           de trecenas, veintenas y días regulares que el Toro individual.
    - v: Ángulo del Tonalpohualli módulo 13 alrededor del anillo del toro.
    - u: Ángulo del Tonalpohualli módulo 20 en la sección transversal (+72° igual que Toro).
    """
    phi = 2.0 * np.pi * (toro_idx / float(TOTAL_TOROS))
    v = 2.0 * np.pi * (q_val / 13.0)
    u = 2.0 * np.pi * (r_val / 20.0) + (72.0 * np.pi / 180.0)

    # Coordenadas locales en el marco del toro
    x_loc = (r_toro + r_minor * np.cos(u)) * np.cos(v)
    z_loc = (r_toro + r_minor * np.cos(u)) * np.sin(v)
    y_loc = r_minor * np.sin(u)

    # Transformación a coordenadas globales de la dona
    X = (R_macro + x_loc) * np.cos(phi) - y_loc * np.sin(phi)
    Y = (R_macro + x_loc) * np.sin(phi) + y_loc * np.cos(phi)
    Z = z_loc

    return X, Y, Z

# ============================================================
# 3. Clasificación de Puntos y Estructura de Datos
# ============================================================
points_data = {}
trajectory_data = []

# Trecenas de inicio en el Tonalpohualli (días 1 a 260)
TRECENAS_TLAHUIZTLANPA = [1, 53, 105, 157, 209]
TRECENAS_HUITZTLANPA   = [14, 66, 118, 170, 222]
TRECENAS_CIHUATLANPA   = [27, 79, 131, 183, 235]
TRECENAS_MICTLANPA     = [40, 92, 144, 196, 248]

for n in range(1, TOTAL_DIAS + 1):
    # Índice del toro actual (0 a 72) y número de toro (1 a 73)
    k = (n - 1) // DIAS_POR_TORO
    toro_num = k + 1

    # Día relativo dentro del toro actual (1 a 260)
    d_toro = ((n - 1) % DIAS_POR_TORO) + 1

    # Coordenadas cíclicas del toro:
    # Día 1: q = 1, r = 1 -> Par (1, 1), 1-Lagarto
    # Día 260: q = 0, r = 0 -> Par (0, 0), 13-Flor
    # Día 261: q = 1, r = 1 -> Par (1, 1), 1-Lagarto
    # Día 262: q = 2, r = 2 -> Par (2, 2), 2-Viento
    q = d_toro % 13
    r = d_toro % 20
    numeral = 13 if q == 0 else q
    sym_name = simbolos_info[r]["name"]
    sym_file = simbolos_info[r]["file"]

    # Ciclo solar de 365 días (Xihuitl)
    anio_num = ((n - 1) // DIAS_ANIO_SOLAR) + 1  # 1 a 52
    d_anio = ((n - 1) % DIAS_ANIO_SOLAR) + 1     # 1 a 365

    is_nemontemi = (361 <= d_anio <= 365)
    is_inicio_anio = (d_anio == 1)

    # Coordenadas 3D en el toro k de la dona
    X, Y, Z = mapear_selenoide_torico(q, r, k)

    # Determinación de clase y nombre
    if is_nemontemi:
        dia_nem = d_anio - 360
        class_key = 'nemontemi'
        class_name = f'Nemontemi (Día {dia_nem} de 5)'
    elif is_inicio_anio and anio_num > 1:
        class_key = 'inicio_anio'
        class_name = f'Inicio de Año {anio_num} (365 días)'
    elif q == 1:
        if d_toro in TRECENAS_TLAHUIZTLANPA:
            class_key = 'tlahuiztlanpa'
            class_name = 'Inicio de Trecena Tlahuiztlanpa'
        elif d_toro in TRECENAS_HUITZTLANPA:
            class_key = 'huitztlanpa'
            class_name = 'Inicio de Trecena Huitztlanpa'
        elif d_toro in TRECENAS_CIHUATLANPA:
            class_key = 'cihuatlanpa'
            class_name = 'Inicio de Trecena Cihuatlanpa'
        elif d_toro in TRECENAS_MICTLANPA:
            class_key = 'mictlanpa'
            class_name = 'Inicio de Trecena Mictlanpa'
        else:
            class_key = 'tlahuiztlanpa'
            class_name = 'Inicio de Trecena Tlahuiztlanpa'
    elif r == 1:
        class_key = 'familia_q_1'
        class_name = 'Inicio de Veintena'
    else:
        class_key = 'base'
        class_name = 'Día Regular'

    points_data[str(n)] = {
        "q": q,
        "r": r,
        "numeral": numeral,
        "symName": sym_name,
        "symFile": sym_file,
        "className": class_name,
        "classKey": class_key,
        "toro": toro_num,
        "diaToro": d_toro,
        "anio": anio_num,
        "diaAnio": d_anio,
        "isNemontemi": is_nemontemi,
        "isInicioAnio": is_inicio_anio
    }

    trajectory_data.append({
        "n": int(n),
        "x": round(float(X), 2),
        "y": round(float(Y), 2),
        "z": round(float(Z), 2)
    })

# ============================================================
# 4. Exportar a JSON
# ============================================================
output_data = {
    "points": points_data,
    "trajectory": trajectory_data,
    "metadata": {
        "tipo": "Solenoide Tórico (Dona de Toros)",
        "totalToros": TOTAL_TOROS,
        "diasPorToro": DIAS_POR_TORO,
        "totalDias": TOTAL_DIAS,
        "totalAnios": 52,
        "diasPorAnio": DIAS_ANIO_SOLAR,
        "R_macro": R_macro,
        "r_toro": r_toro,
        "r_minor": r_minor
    }
}

os.makedirs(os.path.dirname(output_path), exist_ok=True)
with open(output_path, "w", encoding="utf-8") as f:
    json.dump(output_data, f, ensure_ascii=False)

print(f"¡Datos de Selenoide Tórico exportados exitosamente en: {output_path}!")
print(f"Total puntos: {len(points_data)}, Total trayectoria: {len(trajectory_data)}")
