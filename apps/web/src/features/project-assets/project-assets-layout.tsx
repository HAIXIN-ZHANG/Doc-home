import { Logout } from './logout';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { css } from '../../../styled-system/css';

export function ProjectTrail({ project, review = false }: { project?: string; review?: boolean }) {
  const brand = <span className={css({ textStyle: 'pageTitle', color: 'action.primary' })}>DocHome</span>;
  return (
    <div
      className={css({
        display: 'flex',
        gap: { mobile: '1', tablet: '5' },
        flexDirection: { mobile: 'column', tablet: 'row' },
        alignItems: { tablet: 'center' },
        minW: '0',
      })}
    >
      <span className={css({ pr: '5', borderRightWidth: { tablet: '1px' }, borderColor: 'border' })}>
        {review ? brand : (
          <Link
            href="/"
            aria-label="DocHome home"
            className={css({
              display: 'inline-flex',
              rounded: 'control',
              _focusVisible: { outline: '2px solid', outlineColor: 'focus.ring', outlineOffset: '4px' },
            })}
          >
            {brand}
          </Link>
        )}
      </span>
      <span className={css({ fontWeight: 'medium', overflowWrap: 'anywhere' })}>
        {project ?? 'Project workspace'}
      </span>
      {project && (
        <span className={css({ display: { mobile: 'none', tablet: 'inline' }, textStyle: 'small', color: 'fg.muted' })}>
          /　 {review ? 'Requests' : 'Workspace'}
        </span>
      )}
    </div>
  );
}

export function ProjectAssetsLayout({ children, project }: { children: ReactNode; project?: string }) {
  return (
    <>
      <header className={css({ bg: 'bg.surface', borderBottomWidth: '1px', borderColor: 'border' })}>
        <div
          className={css({
            maxWidth: 'page',
            mx: 'auto',
            px: { mobile: '5', tablet: '8' },
            minH: '68px',
            py: '2',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '4',
          })}
        >
          <ProjectTrail project={project} />
          <Logout />
        </div>
      </header>
      <main
        className={css({
          maxWidth: 'page',
          mx: 'auto',
          px: { mobile: '5', tablet: '8' },
          pt: { mobile: '6', tablet: '10' },
          pb: { mobile: '8', tablet: '12' },
          display: 'flex',
          flexDirection: 'column',
          gap: { mobile: '6', desktop: '8' },
        })}
      >
        {children}
      </main>
    </>
  );
}
