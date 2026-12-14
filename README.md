# Docuvia AI · Frontend

Interfaz web de **Docuvia AI**. Tiene dos experiencias en la misma aplicación:

## Probar la demo

**Demo en línea:** https://docuvia.amplify.app/

**Como ciudadano (sin cuenta)**
1. Elija **Salud** o **Educación** y describa su trámite, o elíjalo de la lista.
2. Suba los documentos de ejemplo de la carpeta [`documentos-demo/`](/documentos-demo).
3. Vea el checklist, la recomendación de la IA y, con el expediente completo, programe la cita.

**Como revisor**
1. Entre en **Acceso revisores** (arriba a la derecha).
2. Use la cuenta de demostración:
   - Correo: `admintest@test.com`
   - Contraseña: `admintest7`
3. Elija una categoría y revise los expedientes: campos extraídos, evidencia y correcciones.

> ⚠️ Es una demo pública con fines de evaluación. Use solo los documentos de ejemplo; no suba documentos reales.

---

## Tecnologías y servicios de AWS

| | Uso |
|---|---|
| **Next.js 16 + React 19** | Aplicación exportada como **sitio estático** (`output: "export"`): todas las páginas funcionan en el navegador. |
| **Tailwind CSS 4** | Estilos. Diseño claro, moderno y responsive, con animaciones suaves. |
| **TypeScript** | Tipos que reflejan exactamente las respuestas del backend (`lib/tipos.ts`). |
| **AWS Amplify Hosting** | Publica el sitio estático con CDN y HTTPS. Cada `git push` vuelve a desplegar (`amplify.yml`). |
| **Amazon Cognito** + Amplify JS v6 | Login de revisores: inicio de sesión, cambio de contraseña temporal y recuperación con código. |
| **Amazon API Gateway** | Toda la comunicación con el backend. Las rutas de revisor envían el ID token de Cognito. |
| **Amazon S3** | Los archivos se suben **directo del navegador a S3** con URL prefirmadas, con barra de progreso. |
| **lucide-react** | Íconos. |

---

## Pantallas

| Ruta | Quién | Qué hace |
|---|---|---|
| `/` | Ciudadano | Elige la categoría (Educación o Salud) y retoma trámites anteriores ("Continúe donde quedó"). |
| `/?categoria=salud` | Ciudadano | Describe su trámite en texto libre (la IA lo identifica) o lo elige del catálogo de esa categoría. |
| `/expediente?id=…` | Ciudadano | Preguntas, carga de documentos, checklist en vivo, recomendación y acción final. |
| `/login` | Revisor | Inicio de sesión y elección de la categoría que va a revisar. |
| `/revisor` | Revisor | Lista de expedientes de su categoría, con indicadores por estado, filtros y búsqueda. |
| `/revisor/detalle?id=…` | Revisor | Datos extraídos por la IA, evidencia, validaciones, corrección de campos y archivo original. |

---

## Flujo del ciudadano

```mermaid
flowchart TD
    A[Elige la categoría<br/>Educación · Salud] --> B[Describe su trámite<br/>en sus palabras]
    B -->|Bedrock lo identifica| C[Ve lo que va a necesitar]
    C --> D[Responde 2-4 preguntas<br/>que activan requisitos]
    D --> E[Sube todos sus documentos<br/>directo a S3]
    E -->|Textract + Bedrock<br/>en segundos| F{¿Expediente completo?}
    F -- No --> G[Checklist: pendiente / por corregir<br/>+ recomendación de la IA]
    G --> E
    F -- Sí --> H[Acción final]
    H -->|Salud| I[Elige día y hora de la cita]
    H -->|Educación| J[Recibe la matrícula o el certificado<br/>en su correo]
```

- **Checklist en vivo:** mientras los documentos se analizan, la página consulta el expediente cada 2,5
  segundos. Cada requisito aparece como recibido, pendiente, por corregir, opcional o por confirmar.
- **Coherencia entre documentos:** si el nombre o el número de documento no coincide entre archivos,
  se muestra una alerta con los valores encontrados.
- **Recomendación:** se actualiza sola cuando cambian las respuestas o los documentos.
- **Sin cuenta:** el expediente se identifica por un enlace con un ID imposible de adivinar. El botón
  "Guardar enlace" lo copia, y el navegador recuerda los trámites recientes.
- **Acción final (simulada):** cuando todos los requisitos están en verde se habilita un botón.
  - **Salud:** "Elija el día y la cita disponible" → calendario, horarios y correo → "¡Su cita ha sido programada!".
  - **Matrícula:** "La información de la matrícula llegará a su correo".
  - **Certificado:** "Su certificado será enviado en las próximas 48 horas".

  Toda la simulación está en `lib/accionesFinales.ts`. Para hacerla real basta con reemplazar la función
  `enviarAccionFinal()` por una llamada a la API.

## Flujo del revisor

```mermaid
flowchart LR
    A[Acceso revisores] --> B[Login con Cognito]
    B -->|primer ingreso| C[Cambia la contraseña temporal]
    B --> D[Elige la categoría]
    C --> D
    D --> E[Lista de expedientes<br/>de esa categoría]
    E --> F[Detalle: campos, evidencia,<br/>confianza y validaciones]
    F --> G[Corrige campos o<br/>reasigna el tipo de documento]
    G --> H[Re-evalúa el expediente]
```

---

## Estructura

```
frontend/
├── app/
│   ├── layout.tsx               Estructura general, fondo y proveedor de sesión
│   ├── globals.css              Tema (Tailwind 4), tipografía y componentes base
│   ├── page.tsx                 Inicio: categorías → describir el trámite
│   ├── expediente/page.tsx      Expediente del ciudadano
│   ├── login/page.tsx           Login de revisores + elección de categoría
│   └── revisor/
│       ├── page.tsx             Panel: lista de expedientes
│       └── detalle/page.tsx     Detalle y corrección de un expediente
├── components/
│   ├── Encabezado.tsx           Barra superior (ciudadano o revisor)
│   ├── ProveedorSesion.tsx      Sesión de Cognito, categoría del revisor y protección de /revisor
│   ├── Checklist.tsx            Requisitos, barra de progreso y alertas de coherencia
│   ├── CargaDocumentos.tsx      Arrastrar y soltar, subida a S3 con progreso, estado del análisis
│   ├── Preguntas.tsx            Preguntas sí/no, de opción, numéricas y de texto
│   ├── Recomendacion.tsx        Recomendación de la IA, siguiente paso y nota del trámite
│   ├── AccionFinal.tsx          Botón final, modal de cita o correo y confirmación (simulado)
│   ├── Modal.tsx                Modal accesible (se dibuja sobre toda la página)
│   ├── MisTramites.tsx          "Continúe donde quedó"
│   ├── Insignias.tsx, Seccion.tsx
├── lib/
│   ├── api.ts                   Cliente de la API (agrega el token de Cognito si hay sesión)
│   ├── auth.ts                  Configuración de Amplify/Cognito y mensajes de error en español
│   ├── tipos.ts                 Tipos de las respuestas del backend
│   ├── useExpediente.ts         Carga y consulta periódica del expediente
│   ├── accionesFinales.ts       Textos y lógica simulada de la acción final
│   ├── local.ts                 Datos recordados en el navegador
│   ├── estilos.ts, formato.ts   Colores por estado, íconos y formatos de texto y fecha
├── next.config.ts               Exportación estática
└── .env.local.example           Variables de entorno
```

---

## Variables de entorno

Copie `.env.local.example` como `.env.local`:

| Variable | De dónde sale |
|---|---|
| `NEXT_PUBLIC_API_URL` | Output `ApiUrl` de `sam deploy` (sin `/` al final) |
| `NEXT_PUBLIC_COGNITO_USER_POOL_ID` | Output `UserPoolId` |
| `NEXT_PUBLIC_COGNITO_CLIENT_ID` | Output `UserPoolClientId` |

Si se dejan vacías las dos variables de Cognito, la app funciona en **modo local**, sin login, lo cual es
útil con la API simulada.

## Ejecutar en local

```bash
cd frontend
npm install
npm run dev            # http://localhost:3000
```

Sin AWS, con la API simulada del backend:
```bash
python backend/servidor_local.py                    # en otra terminal
# .env.local -> NEXT_PUBLIC_API_URL=http://localhost:8000
```

## Publicar en AWS Amplify Hosting

`npm run build` genera la carpeta `out/` con el sitio estático.

1. **Con Git (recomendado):** en la consola de Amplify, conecte el repositorio, marque *monorepo* con la
   carpeta `frontend` y agregue las tres variables de entorno. El archivo `amplify.yml` de la raíz del
   repositorio indica cómo compilar.
2. **Sin Git:** ejecute `npm run build`, comprima el **contenido** de `out/` y súbalo con
   *Deploy without Git*.

> Se publica como sitio estático porque Amplify Hosting administra el renderizado en servidor solo para
> Next.js 12 a 15. Como todas las páginas funcionan en el navegador, no se pierde nada.

---

## Decisiones de diseño

- **Una sola acción por pantalla:** primero el área, luego el trámite y después los documentos. La persona
  nunca ve una lista larga de requisitos que no le aplican.
- **Lenguaje claro y en español de Colombia**, con trato de "usted" y mensajes de error comprensibles.
- **Colores consistentes por estado:** verde = recibido, rojo = pendiente, ámbar = por corregir,
  violeta = por confirmar.
- **Responsive:** en celular los modales salen desde abajo y las columnas se apilan.
- **Accesibilidad:** foco visible, etiquetas en los controles y modales que se cierran con Esc.
