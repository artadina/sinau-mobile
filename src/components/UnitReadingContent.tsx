import { useCallback, useEffect, useMemo, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import RenderHTML, { type CustomBlockRenderer } from 'react-native-render-html';
import { BASE_URL } from '../api/client';
import { getToken } from '../storage/token';
import { AppText } from './AppText';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';

type Props = {
  unitId: string;
  html: string;
};

const allowedTags = new Set([
  'p',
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
  'ul',
  'ol',
  'li',
  'img',
]);

function getPrivateImageUri(uri: string, unitId: string) {
  try {
    const base = new URL(BASE_URL);
    const image = new URL(uri, base);
    const prefix = `/api/units/${encodeURIComponent(unitId)}/material/images/`;
    const imageName = image.pathname.startsWith(prefix)
      ? image.pathname.slice(prefix.length)
      : '';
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
  const [aspectRatio, setAspectRatio] = useState(1);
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
      style={{ width, aspectRatio }}
      onLoad={({ source }) => {
        if (source.width > 0 && source.height > 0) {
          setAspectRatio(source.width / source.height);
        }
      }}
      onError={() => setFailed(true)}
    />
  );
}

export function UnitReadingContent({ unitId, html }: Props) {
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

  const contentWidth = Math.max(0, width - spacing.xl * 2);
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

  return (
    <>
      {tokenError ? (
        <AppText accessibilityRole="alert" style={{ marginBottom: spacing.sm }}>
          Sebagian gambar belum bisa ditampilkan.
        </AppText>
      ) : null}
      {tokenLoaded && html.trim() ? (
        <RenderHTML
          contentWidth={contentWidth}
          source={{ html, baseUrl: BASE_URL }}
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
          baseStyle={typography.body}
          tagsStyles={{
            p: { marginTop: spacing.xs, marginBottom: spacing.sm },
            h1: {
              ...typography.title,
              marginTop: spacing.md,
              marginBottom: spacing.sm,
            },
            h2: {
              ...typography.heading,
              marginTop: spacing.md,
              marginBottom: spacing.sm,
            },
            h3: {
              ...typography.heading,
              marginTop: spacing.sm,
              marginBottom: spacing.xs,
            },
            h4: {
              ...typography.bodyStrong,
              marginTop: spacing.sm,
              marginBottom: spacing.xs,
            },
            h5: {
              ...typography.bodyStrong,
              marginTop: spacing.sm,
              marginBottom: spacing.xs,
            },
            h6: {
              ...typography.bodyStrong,
              marginTop: spacing.sm,
              marginBottom: spacing.xs,
            },
            strong: typography.bodyStrong,
            b: typography.bodyStrong,
            em: { fontStyle: 'italic' },
            i: { fontStyle: 'italic' },
            li: { marginBottom: spacing.xs },
            img: { maxWidth: '100%', alignSelf: 'center' },
          }}
          defaultTextProps={{ maxFontSizeMultiplier: 1.3 }}
          renderersProps={{
            img: { enableExperimentalPercentWidth: true },
          }}
        />
      ) : null}
    </>
  );
}
