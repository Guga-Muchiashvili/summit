// ============================================================
// Vercel serverless entry — ამავე Express აპს ემსახურება (listen-ის გარეშე).
// Vercel-ზე deploy: Root Directory = server. ყველა request აქ მოდის (vercel.json).
// ============================================================
import { app } from '../src/app.js';
export default app;
