import { useCallback, useEffect, useMemo, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import RenderHTML, {
  defaultSystemFonts,
  type CustomBlockRenderer,
} from 'react-native-render-html';
import { BASE_URL } from '../api/client';
import { getToken } from '../storage/token';
import { AppText } from './AppText';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';

type Props = {
  unitId: string;
  html: string;
  horizontalInset?: number;
};

const systemFonts = [
  ...defaultSystemFonts,
  'PlusJakartaSans_400Regular',
  'PlusJakartaSans_400Regular_Italic',
  'PlusJakartaSans_600SemiBold',
  'PlusJakartaSans_700Bold',
  'PlusJakartaSans_700Bold_Italic',
];

const allowedTags = new Set([
  'p',
  'br',
  'hr',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'del',
  'blockquote',
  'pre',
  'code',
  'ul',
  'ol',
  'li',
  'figure',
  'figcaption',
  'div',
  'span',
  'img',
]);

function isLoopbackHost(hostname: string) {
  return hostname === '127.0.0.1' || hostname === 'localhost';
}

export function normalizeReadingHtml(html: string): string {
  return html
    .replace(
      /<p(?:\s[^>]*)?>\s*(?:<br\s*\/?>|&nbsp;|\u00a0|\s)*<\/p>/gi,
      ''
    )
    .replace(/(?:<br\s*\/?>\s*){2,}/gi, '<br />')
    .replace(/<li(\b[^>]*)>([\s\S]*?)<\/li>/gi, (_match, attrs: string, inner: string) => {
      const cleaned = inner
        .replace(/<\/p>\s*<p(?:\s[^>]*)?>/gi, '<br />')
        .replace(/<\/?p(?:\s[^>]*)?>/gi, '')
        .trim();
      return `<li${attrs}>${cleaned}</li>`;
    })
    .trim();
}

function getPrivateImageUri(uri: string, unitId: string) {
  try {
    const base = new URL(BASE_URL);
    const image = new URL(uri, base);
    const prefix = `/api/units/${encodeURIComponent(unitId)}/material/images/`;
    const imageName = image.pathname.startsWith(prefix)
      ? image.pathname.slice(prefix.length)
      : '';
    if (
      isLoopbackHost(image.hostname) &&
      !isLoopbackHost(base.hostname) &&
      imageName
    ) {
      image.protocol = base.protocol;
      image.host = base.host;
    }
    if (
      image.origin !== base.origin ||
      image.username ||
      image.password ||
      !['http:', 'https:'].includes(image.protocol) ||
      !imageName ||
      imageName.includes('/') ||
      imageName.includes('\\') ||
      /%2f|%5c/i.test(imageName) ||
      imageName === '.' ||
      imageName === '..' ||
      image.search ||
      image.hash
    ) {
      return null;
    }
    return image.toString();
  } catch {
    return null;
  }
}

function AuthenticatedMaterialImage({
  uri,
  token,
  alt,
  width,
}: {
  uri: string;
  token: string;
  alt: string;
  width: number;
}) {
  const [aspectRatio, setAspectRatio] = useState(16 / 9);
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <AppText accessibilityRole="alert" variant="caption">
        Gambar belum bisa ditampilkan. Coba muat ulang materi.
      </AppText>
    );
  }

  return (
    <Image
      accessibilityLabel={alt || 'Gambar materi'}
      contentFit="contain"
      source={{ uri, headers: { Authorization: `Bearer ${token}` } }}
      style={{
        aspectRatio,
        borderRadius: spacing.inputRadius,
        marginVertical: spacing.sm,
        width,
      }}
      onLoad={({ source }) => {
        if (source.width > 0 && source.height > 0) {
          setAspectRatio(source.width / source.height);
        }
      }}
      onError={() => setFailed(true)}
    />
  );
}

export function UnitReadingContent({
  unitId,
  html,
  horizontalInset = spacing.xl * 2,
}: Props) {
  const { width } = useWindowDimensions();
  const [token, setToken] = useState<string | null>(null);
  const [tokenLoaded, setTokenLoaded] = useState(false);
  const [tokenError, setTokenError] = useState(false);

  useEffect(() => {
    let active = true;
    void getToken()
      .then((value) => {
        if (active) {
          setToken(value);
          setTokenLoaded(true);
        }
      })
      .catch(() => {
        if (active) {
          setToken(null);
          setTokenLoaded(true);
          setTokenError(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  // FR-L11, AC-45: render only passive text and authenticated unit images.
  const ignoreDomNode = useCallback(
    (node: { type: string; name?: string; attribs?: Record<string, string> }) => {
      if (node.type !== 'tag') return false;
      if (!node.name || !allowedTags.has(node.name.toLowerCase())) return true;
      if (node.name.toLowerCase() !== 'img') return false;
      const source = node.attribs?.src;
      return !token || !source || !getPrivateImageUri(source, unitId);
    },
    [token, unitId]
  );

  const contentWidth = Math.max(0, width - horizontalInset);
  const imageRenderer = useMemo<CustomBlockRenderer>(
    () =>
      function MaterialImageRenderer({ tnode }) {
        const uri = getPrivateImageUri(tnode.attributes.src ?? '', unitId);
        if (!uri || !token) return null;
        return (
          <AuthenticatedMaterialImage
            uri={uri}
            token={token}
            alt={tnode.attributes.alt ?? ''}
            width={contentWidth}
          />
        );
      },
    [contentWidth, token, unitId]
  );

  const normalizedHtml = useMemo(() => normalizeReadingHtml(html), [html]);

  return (
    <>
      {tokenError ? (
        <AppText accessibilityRole="alert" style={{ marginBottom: spacing.sm }}>
          Sebagian gambar belum bisa ditampilkan.
        </AppText>
      ) : null}
      {tokenLoaded && normalizedHtml ? (
        <RenderHTML
          contentWidth={contentWidth}
          source={{ html: normalizedHtml, baseUrl: BASE_URL }}
          systemFonts={systemFonts}
          ignoreDomNode={ignoreDomNode}
          ignoredDomTags={[
            'script',
            'style',
            'iframe',
            'object',
            'embed',
            'form',
            'input',
            'button',
            'video',
            'audio',
            'source',
            'link',
            'meta',
            'base',
            'svg',
            'math',
            'template',
          ]}
          enableCSSInlineProcessing={false}
          renderers={{ img: imageRenderer }}
          baseStyle={{
            ...typography.body,
            lineHeight: 24,
          }}
          tagsStyles={{
            p: {
              marginTop: 0,
              marginBottom: spacing.xs,
              lineHeight: 24,
            },
            h1: {
              color: colors.text,
              fontFamily: 'PlusJakartaSans_700Bold',
              fontSize: 22,
              lineHeight: 29,
              marginTop: spacing.sm,
              marginBottom: spacing.xs,
            },
            h2: {
              color: colors.text,
              fontFamily: 'PlusJakartaSans_700Bold',
              fontSize: 19,
              lineHeight: 26,
              marginTop: spacing.sm,
              marginBottom: spacing.xxs,
            },
            h3: {
              color: colors.text,
              fontFamily: 'PlusJakartaSans_700Bold',
              fontSize: 18,
              lineHeight: 24,
              marginTop: spacing.xs,
              marginBottom: spacing.xxs,
            },
            h4: {
              color: colors.text,
              fontFamily: 'PlusJakartaSans_700Bold',
              fontSize: 17,
              lineHeight: 23,
              marginTop: spacing.xs,
              marginBottom: spacing.xxs,
            },
            h5: {
              color: colors.text,
              fontFamily: 'PlusJakartaSans_700Bold',
              fontSize: 17,
              lineHeight: 23,
              marginTop: spacing.xs,
              marginBottom: spacing.xxs,
            },
            h6: {
              color: colors.text,
              fontFamily: 'PlusJakartaSans_700Bold',
              fontSize: 17,
              lineHeight: 23,
              marginTop: spacing.xs,
              marginBottom: spacing.xxs,
            },
            strong: {
              fontFamily: 'PlusJakartaSans_700Bold',
            },
            b: {
              fontFamily: 'PlusJakartaSans_700Bold',
            },
            em: {
              fontFamily: 'PlusJakartaSans_400Regular_Italic',
              fontStyle: 'italic',
            },
            i: {
              fontFamily: 'PlusJakartaSans_400Regular_Italic',
              fontStyle: 'italic',
            },
            u: {
              textDecorationLine: 'underline',
            },
            s: {
              textDecorationLine: 'line-through',
            },
            del: {
              textDecorationLine: 'line-through',
            },
            blockquote: {
              backgroundColor: colors.primarySoft,
              borderLeftColor: colors.primary,
              borderLeftWidth: 3,
              borderRadius: spacing.xs,
              color: colors.text,
              marginHorizontal: 0,
              marginVertical: spacing.xs,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.xs,
            },
            ul: {
              marginTop: 0,
              marginBottom: spacing.xs,
              paddingLeft: spacing.md,
            },
            ol: {
              marginTop: 0,
              marginBottom: spacing.xs,
              paddingLeft: spacing.md,
            },
            li: {
              marginTop: 0,
              marginBottom: spacing.xxs,
            },
            figure: {
              marginHorizontal: 0,
              marginVertical: spacing.xs,
            },
            figcaption: {
              ...typography.caption,
              marginTop: spacing.xxs,
              textAlign: 'center',
            },
            hr: {
              backgroundColor: colors.border,
              height: spacing.hairline,
              marginVertical: spacing.sm,
            },
            img: { maxWidth: '100%', alignSelf: 'center' },
          }}
          defaultTextProps={{ maxFontSizeMultiplier: 1.3 }}
          renderersProps={{
            img: { enableExperimentalPercentWidth: true },
            ol: {
              markerTextStyle: {
                color: colors.text,
                fontFamily: 'PlusJakartaSans_600SemiBold',
                fontSize: typography.body.fontSize,
                lineHeight: 24,
              },
            },
            ul: {
              markerTextStyle: {
                color: colors.primary,
                fontFamily: 'PlusJakartaSans_700Bold',
                fontSize: typography.body.fontSize,
                lineHeight: 24,
              },
            },
          }}
        />
      ) : null}
    </>
  );
}
