import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { healthRoute } from './routes/health';
import { itemsRoutes } from './routes/items';
import { dataRoutes } from './routes/data';
import { atRiskRoute } from './routes/atRisk';
import { coursesRoute } from './routes/courses';
import { progressRoute } from './routes/progress';
import { teacherRoutes } from './routes/teacher';
// DEV B: AI routes
import { studyPlanRoute } from './routes/studyPlan';
import { readinessRoute } from './routes/readiness';
import { sidebarRoute } from './routes/sidebar';

type RouteHandler = (event: APIGatewayProxyEventV2) => Promise<APIGatewayProxyResultV2>;

interface Route {
  method: string;
  path: RegExp;
  handler: RouteHandler;
}

const routes: Route[] = [
  // ── Existing ──────────────────────────────────────────────
  { method: 'GET', path: /^\/api\/health$/, handler: healthRoute },
  { method: 'GET', path: /^\/api\/items$/, handler: itemsRoutes.list },
  { method: 'GET', path: /^\/api\/items\/([^/]+)$/, handler: itemsRoutes.get },
  { method: 'POST', path: /^\/api\/items$/, handler: itemsRoutes.create },
  { method: 'PUT', path: /^\/api\/items\/([^/]+)$/, handler: itemsRoutes.update },
  { method: 'DELETE', path: /^\/api\/items\/([^/]+)$/, handler: itemsRoutes.delete },
  { method: 'GET', path: /^\/api\/data$/, handler: dataRoutes.list },
  { method: 'GET', path: /^\/api\/data\/([^/]+)$/, handler: dataRoutes.get },

  // ── DEV A: Data & Risk ────────────────────────────────────
  { method: 'POST', path: /^\/api\/at-risk$/, handler: atRiskRoute },
  { method: 'GET', path: /^\/api\/courses$/, handler: coursesRoute },
  { method: 'GET', path: /^\/api\/progress\/([^/]+)$/, handler: progressRoute },
  { method: 'POST', path: /^\/api\/teacher\/description$/, handler: teacherRoutes.save },
  { method: 'GET', path: /^\/api\/teacher\/description\/([^/]+)$/, handler: teacherRoutes.get },

  // ── DEV B: AI ─────────────────────────────────────────────
  { method: 'POST', path: /^\/api\/study-plan$/, handler: studyPlanRoute },
  { method: 'POST', path: /^\/api\/readiness\/check$/, handler: readinessRoute },
  { method: 'POST', path: /^\/api\/sidebar\/chat$/, handler: sidebarRoute },
];

export const router = async (
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2> => {
  const method = event.requestContext.http.method;

  // Handle AWS HTTP API stage prefix: if path starts with /stage/api, strip the /stage
  const stage = event.requestContext.stage;
  if (stage && stage !== '$default' && event.rawPath.startsWith(`/${stage}/`)) {
    event.rawPath = event.rawPath.substring(stage.length + 1);
  }

  const path = event.rawPath;

  // Handle OPTIONS preflight
  if (method === 'OPTIONS') {
    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
      body: '',
    };
  }

  for (const route of routes) {
    if (route.method === method && route.path.test(path)) {
      return route.handler(event);
    }
  }

  return {
    statusCode: 404,
    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    body: JSON.stringify({ error: 'Not found', path, method }),
  };
};
