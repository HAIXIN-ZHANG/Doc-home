import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import { projectAssetsPath } from './asset-urls';
import { parseProjectAssets } from './project-assets-types';
import type { ProjectAssets } from './project-assets-types';

export class ProjectAssetsApiError extends Error {
  constructor(
    public readonly status: number,
    requestId: string | null,
  ) {
    super(
      `Project assets could not be loaded (status ${status}, request ${requestId ?? 'unknown'})`,
    );
  }
}

export async function getProjectAssets(projectId: string): Promise<ProjectAssets> {
  const origin = process.env.API_INTERNAL_URL ?? 'http://localhost:3001';
  const session = (await cookies()).get('dochome_owner');
  if (!session) redirect('/login');
  const response = await fetch(new URL(projectAssetsPath(projectId), origin), {
    headers: { cookie: 'dochome_owner=' + encodeURIComponent(session.value) },
    cache: 'no-store',
    signal: AbortSignal.timeout(10_000),
  });
  if (response.status === 401) redirect('/login');
  if (!response.ok)
    throw new ProjectAssetsApiError(response.status, response.headers.get('x-request-id'));
  return parseProjectAssets(await response.json(), projectId);
}
