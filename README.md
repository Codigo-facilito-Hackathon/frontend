# Docuvia — frontend (Next.js + React + Tailwind)

Pantallas:
- `/` asistente: la persona describe su trámite, la IA lo identifica y se crea el expediente.
- `/expediente/[id]` preguntas, carga de documentos (varios a la vez) y checklist en vivo con recomendación.
- `/revisor` lista de expedientes con filtros por estado.
- `/revisor/[id]` datos extraídos por la IA, corrección de campos, reasignar tipo de documento y ver el original.

## Arrancar

```bash
cd frontend
npm install
cp .env.local.example .env.local    # y ponga la ApiUrl de "sam deploy"
npm run dev                         # http://localhost:3000
```

**CORS:** Next.js corre en el puerto 3000. Vuelva a desplegar el backend con `OrigenFrontend=http://localhost:3000`
(`sam deploy --parameter-overrides OrigenFrontend=http://localhost:3000`, o edite `samconfig.toml`).
Cuando publique el frontend (por ejemplo en AWS Amplify), repita con la URL pública.

## Sin AWS (API simulada)

Para trabajar en el frontend sin desplegar ni gastar en Bedrock/Textract:

```bash
pip install "moto[dynamodb,s3]" boto3 jsonschema
python backend/servidor_local.py           # http://localhost:8000
# frontend/.env.local -> NEXT_PUBLIC_API_URL=http://localhost:8000
```

Usa el código real del backend con AWS emulado. El tipo de documento se deduce del nombre del archivo
(`cedula.jpg`, `registro_civil.pdf`, `eps_retirado.pdf`, `tarjeta_otro.png`…); vea el encabezado del script.

## Publicar en AWS Amplify

Amplify Hosting detecta Next.js automáticamente: conecte el repositorio, ponga `frontend` como carpeta raíz
de la app y agregue la variable de entorno `NEXT_PUBLIC_API_URL`.
