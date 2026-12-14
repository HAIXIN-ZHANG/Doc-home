import { defineConfig } from '@pandacss/dev';
import basePreset from '@pandacss/preset-base';
import pandaPreset from '@pandacss/preset-panda';

// Keep disabled colors in the same cascade layer as each visual variant.
const disabledButton = {
  bg: 'bg.subtle',
  color: 'fg.muted',
  borderColor: 'border',
  boxShadow: 'none',
  cursor: 'not-allowed',
} as const;

export default defineConfig({
  presets: [basePreset, pandaPreset],
  preflight: true,
  include: ['./src/**/*.{ts,tsx}'],
  outdir: 'styled-system',
  theme: {
    // Match the layout names in Figma; replace the preset's breakpoint names.
    breakpoints: {
      mobile: '0rem',
      tablet: '48rem',
      desktop: '64rem',
    },
    extend: {
      tokens: {
        // Product UI values from docs/design/reference-v2/src/tokens.css.
        fonts: {
          editorial: { value: "Newsreader, Georgia, serif" },
          sans: { value: "'Inter Variable', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" },
        },
        radii: {
          control: { value: '10px' },
          row: { value: '14px' },
        },
        shadows: {
          surface: {
            value: '0 1px 2px rgba(0, 0, 0, 0.06), 0 0 0 0.5px rgba(0, 0, 0, 0.10)',
          },
          raised: {
            value: '0 4px 12px -2px rgba(0, 0, 0, 0.08), 0 0 0 0.5px rgba(0, 0, 0, 0.10)',
          },
        },
        sizes: {
          // Includes 32px side padding: the usable desktop content is 1152px.
          page: { value: '76rem' },
        },
      },
      semanticTokens: {
        colors: {
          client: {
            paper: { value: '#F5F0E8' },
            surface: { value: '#FFFDF9' },
            ink: { value: '#14304A' },
            muted: { value: '#5E6670' },
            accent: { value: '#805D41' },
            divider: { value: '#E6DED1' },
            track: { value: '#EFE8DD' },
          },
          bg: {
            selected: { value: '#F0F5F2' },
            canvas: { value: '#F5F5F7' },
            surface: { value: '{colors.white}' },
            subtle: { value: '#EDEDF0' },
            accentSubtle: { value: '#E6EEE9' },
            media: { value: '{colors.black}' },
          },
          fg: {
            DEFAULT: { value: '#1D1D1F' },
            muted: { value: '#515154' },
            onAccent: { value: '{colors.white}' },
          },
          border: {
            DEFAULT: { value: '#E3E3E8' },
            control: { value: '#8A8A8E' },
          },
          action: {
            primary: { value: '#1F4A3D' },
            primaryHover: { value: '#183C31' },
          },
          status: {
            success: { value: '#2D5848' },
            warning: { value: '#7A4E00' },
            warningSoft: { value: '#FBF2DF' },
            danger: { value: '#A8321F' },
            dangerSoft: { value: '{colors.red.50}' },
          },
          focus: {
            ring: { value: '#0071E3' },
          },
        },
      },
      textStyles: {
        pageTitle: {
          value: {
            fontSize: '1.25rem',
            lineHeight: '1.625rem',
            letterSpacing: '-0.018em',
            fontWeight: 'semibold',
          },
        },
        heading: {
          value: {
            fontSize: '0.9375rem',
            lineHeight: '1.25rem',
            letterSpacing: '-0.012em',
            fontWeight: 'semibold',
          },
        },
        body: {
          value: { fontSize: '0.875rem', lineHeight: '1.25rem', letterSpacing: '-0.006em' },
        },
        small: {
          value: { fontSize: '0.8125rem', lineHeight: '1.125rem', letterSpacing: '-0.003em' },
        },
        caption: {
          value: { fontSize: '0.75rem', lineHeight: '1rem', letterSpacing: '0' },
        },
        label: {
          value: {
            fontSize: '0.8125rem',
            lineHeight: '1.125rem',
            letterSpacing: '-0.003em',
            fontWeight: 'medium',
          },
        },
      },
      recipes: {
        assetSection: {
          className: 'asset-section',
          jsx: ['AssetSection'],
          staticCss: ['*'],
          base: { display: 'flex', flexDirection: 'column', minW: '0' },
          variants: {
            visual: {
              surface: {
                gap: '4',
                bg: 'bg.surface',
                borderWidth: '1px',
                borderColor: 'border',
                rounded: 'row',
                boxShadow: 'surface',
                p: { mobile: '4', tablet: '6' },
              },
              plain: { gap: { mobile: '6', desktop: '8' } },
            },
          },
          defaultVariants: { visual: 'surface' },
        },
        textInput: {
          className: 'text-input',
          jsx: ['TextInput'],
          base: {
            w: 'full',
            minW: '0',
            minH: '11',
            px: '3',
            py: '2',
            borderWidth: '1px',
            borderColor: 'border.control',
            rounded: 'control',
            fontWeight: 'normal',
            fontSize: { mobile: '1rem', tablet: '0.875rem' },
            _placeholder: { color: 'fg.muted' },
            _focusVisible: {
              outline: '2px solid',
              outlineColor: 'focus.ring',
              outlineOffset: '2px',
            },
            _disabled: { bg: 'bg.subtle', color: 'fg.muted', cursor: 'not-allowed' },
          },
        },
        button: {
          className: 'button',
          jsx: ['Button'],
          // The wrapper forwards a runtime variant; keep these three small variants available.
          staticCss: ['*'],
          base: {
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '2',
            minHeight: '11',
            px: '4',
            py: '3',
            borderWidth: '1px',
            borderStyle: 'solid',
            borderRadius: 'control',
            textStyle: 'label',
            cursor: 'pointer',
            textDecoration: 'none',
            _focusVisible: {
              outline: '2px solid',
              outlineColor: 'focus.ring',
              outlineOffset: '2px',
            },
          },
          variants: {
            visual: {
              primary: {
                bg: 'action.primary',
                color: 'fg.onAccent',
                borderColor: 'action.primary',
                _disabled: disabledButton,
                '&:not(:disabled):hover': { bg: 'action.primaryHover' },
              },
              secondary: {
                bg: 'bg.surface',
                color: 'action.primary',
                borderColor: 'border',
                boxShadow: 'surface',
                _disabled: disabledButton,
                '&:not(:disabled):hover': { bg: 'bg.accentSubtle', boxShadow: 'raised' },
              },
              danger: {
                bg: 'transparent',
                color: 'status.danger',
                borderColor: 'transparent',
                _disabled: disabledButton,
                '&:not(:disabled):hover': { bg: 'status.dangerSoft' },
              },
            },
          },
          defaultVariants: { visual: 'primary' },
        },
      },
    },
  },
  globalCss: {
    'html, body': { minHeight: '100%' },
    body: { bg: 'bg.canvas', color: 'fg', fontFamily: 'sans', textStyle: 'body' },
    'button, input': { font: 'inherit' },
  },
});
