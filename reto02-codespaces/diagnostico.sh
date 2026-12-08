#!/usr/bin/env bash
# =============================================================
# Reto 02 · Diagnóstico del entorno remoto
# Muestra en qué máquina se está ejecutando el código.
# Ejecútalo en tu PC y en Codespaces y compara las salidas.
# Uso: bash reto02-codespaces/diagnostico.sh
# =============================================================

linea() { printf '%*s\n' 60 '' | tr ' ' '-'; }

linea
echo " DIAGNÓSTICO DEL ENTORNO · Candor Motos"
linea
echo "Fecha y hora (UTC) : $(date -u '+%Y-%m-%d %H:%M:%S')"
echo "Usuario            : $(whoami)"
echo "Nombre de máquina  : $(hostname)"
echo "Sistema operativo  : $(uname -s) $(uname -r)"
if [ -f /etc/os-release ]; then
  echo "Distribución       : $(. /etc/os-release && echo "$PRETTY_NAME")"
fi
echo "Arquitectura CPU   : $(uname -m)"

if command -v nproc >/dev/null 2>&1; then
  echo "Núcleos de CPU     : $(nproc)"
else
  echo "Núcleos de CPU     : $(sysctl -n hw.ncpu 2>/dev/null)"
fi

if command -v free >/dev/null 2>&1; then
  echo "Memoria RAM        : $(free -h | awk '/^Mem:/ {print $2 " total, " $7 " libre"}')"
fi
echo "Disco (carpeta)    : $(df -h . | awk 'NR==2 {print $2 " total, " $4 " libre"}')"
echo "Carpeta actual     : $(pwd)"
echo "Python             : $(python3 --version 2>&1)"
echo "Node.js            : $(node --version 2>/dev/null || echo 'no instalado')"

# Variables que solo existen dentro de GitHub Codespaces
if [ -n "${CODESPACES:-}" ]; then
  echo "¿Es Codespaces?    : SÍ (nombre: ${CODESPACE_NAME:-desconocido})"
else
  echo "¿Es Codespaces?    : NO (estás en tu propio equipo)"
fi

# IP pública: desde dónde sale a internet esta máquina
IP=$(curl -s --max-time 5 https://api.ipify.org || echo "sin conexión")
echo "IP pública         : $IP"
linea
