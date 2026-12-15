import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const FORWARDED_REQUEST_HEADERS = ['accept', 'authorization', 'content-type'] as const;
const FORWARDED_RESPONSE_HEADERS = [
  'content-type',
  'content-disposition',
  'cache-control',
  'etag',
  'last-modified',
  'www-authenticate',
] as const;

async function proxyRequest(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const backendUrl = process.env.BACKEND_API_URL?.replace(/\/+$/, '');
  const secret = process.env.FRONTEND_PROXY_SECRET;
  if (!backendUrl || !secret) {
    return NextResponse.json({ message: 'Proxy backend belum dikonfigurasi.' }, { status: 503 });
  }

  const { path } = await context.params;
  if (!path?.length || path.some((part) => part === '.' || part === '..')) {
    return NextResponse.json({ message: 'Path API tidak valid.' }, { status: 400 });
  }

  const isPublicFeedbackFile = path[0] === 'dashboard' && path[1] === 'peta' && path[2] === 'feedback';
  const upstreamPath = path[0] === 'storage' || isPublicFeedbackFile
    ? path
    : path[0] === 'api'
      ? path
      : ['api', 'v1', ...path];
  const target = new URL(`${backendUrl}/${upstreamPath.map(encodeURIComponent).join('/')}`);
  target.search = request.nextUrl.search;

  const headers = new Headers();
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  headers.set('X-Frontend-Key', secret);

  const method = request.method.toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD';
  const response = await fetch(target, {
    method,
    headers,
    body: hasBody ? await request.arrayBuffer() : undefined,
    cache: 'no-store',
    redirect: 'manual',
  });

  const responseHeaders = new Headers();
  for (const name of FORWARDED_RESPONSE_HEADERS) {
    const value = response.headers.get(name);
    if (value) responseHeaders.set(name, value);
  }
  responseHeaders.set('Cache-Control', response.headers.get('cache-control') || 'no-store');

  return new NextResponse(response.body, {
    status: response.status,
    headers: responseHeaders,
  });
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const DELETE = proxyRequest;
export const PATCH = proxyRequest;
export const HEAD = proxyRequest;
