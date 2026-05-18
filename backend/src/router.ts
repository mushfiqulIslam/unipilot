import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { healthRoute } from './routes/health';
import { itemsRoutes } from './routes/items';
import { dataRoutes } from './routes/data';

type RouteHandler = (event: APIGatewayProxyEventV2) => Promise<APIGatewayProxyResultV2>;

interface Route {
  method: string;
  path: RegExp;
  handler: RouteHandler;
}

const routes: Route[] = [
  { method: 'GET', path: /^\/api\/health$/, handler: healthRoute },
  { method: 'GET', path: /^\/api\/items$/, handler: itemsRoutes.list },
  { method: 'GET', path: /^\/api\/items\/([^/]+)$/, handler: itemsRoutes.get },
  { method: 'POST', path: /^\/api\/items$/, handler: itemsRoutes.create },
  { method: 'PUT', path: /^\/api\/items\/([^/]+)$/, handler: itemsRoutes.update },
  { method: 'DELETE', path: /^\/api\/items\/([^/]+)$/, handler: itemsRoutes.delete },
  { method: 'GET', path: /^\/api\/data$/, handler: dataRoutes.list },
  { method: 'GET', path: /^\/api\/data\/([^/]+)$/, handler: dataRoutes.get },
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

  for (const route of routes) {
    if (route.method === method && route.path.test(path)) {
      return route.handler(event);
    }
  }

  return {
    statusCode: 404,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ error: 'Not found', path, method }),
  };
};
