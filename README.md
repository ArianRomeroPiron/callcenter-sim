# 📞 Call Center English Simulator

Practica llamadas de servicio al cliente en inglés (niveles B1/B2/C1), con voz o escribiendo.

## Modos
- **Scripted**: el cliente sigue un guion. Funciona sin internet y sin API key. Al final te da un checklist (saludo, empatía, verificación, cierre...).
- **AI customer**: un cliente improvisado con la API de **Google Gemini** (key gratis en aistudio.google.com/apikey) o de Anthropic. Reacciona a lo que dices y al final recibes correcciones, puntaje y frases útiles.

## Cómo usarlo
1. Abre `index.html` en **Chrome o Edge** (el micrófono y la voz funcionan mejor ahí).
   - Si el micrófono falla abriendo el archivo directo, sírvelo: `python -m http.server` y entra a `http://localhost:8000`.
2. Elige escenario y nivel, y pulsa **Start call**. Contesta la llamada como agente: *"Thank you for calling..."*.

## Publicarlo en GitHub Pages
```bash
git init
git add .
git commit -m "Call center English simulator"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/callcenter-sim.git
git push -u origin main
```
Luego en GitHub: **Settings → Pages → Branch: main / root**. Tu simulador quedará en `https://TU_USUARIO.github.io/callcenter-sim/`.

## Modo IA y tu API key
- La key se guarda solo en el `localStorage` de tu navegador. **Nunca la escribas dentro del código ni la subas a GitHub.**
- Cada persona que use tu página pública tendrá que poner su propia key.
- Proveedor por defecto: Gemini (`gemini-2.5-flash`). Con Anthropic el modelo por defecto es `claude-haiku-5-5`. Puedes cambiar proveedor y modelo en la pantalla inicial.

## Agregar escenarios
Edita `scenarios.js`: copia un objeto de `SCENARIOS` y cambia `title`, `company`, `brief` (para el modo IA) y `steps` (para el modo guionizado).
