import { useMemo } from 'react';
import {
  View,
  useWindowDimensions,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import RenderHTML, { defaultSystemFonts } from 'react-native-render-html';
import { AppText } from './AppText';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import {
  decodeHtmlEntities,
  hasHtmlTags,
  htmlToPlainText,
  normalizeCompactHtml,
} from '../utils/htmlText';

type TextVariant = keyof typeof typography;

type HtmlTextProps = {
  html: string;
  variant?: TextVariant;
  horizontalInset?: number;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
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
  'span',
  'div',
  'sub',
  'sup',
]);

function ignoreDomNode(node: { type: string; name?: string }) {
  if (node.type !== 'tag') return false;
  return !node.name || !allowedTags.has(node.name.toLowerCase());
}

export function HtmlText({
  html,
  variant = 'body',
  horizontalInset = spacing.lg * 2,
  style,
  textStyle,
}: HtmlTextProps) {
  const { width } = useWindowDimensions();
  const contentWidth = Math.max(0, width - horizontalInset);
  const containsHtml = useMemo(() => hasHtmlTags(html), [html]);
  const normalizedHtml = useMemo(
    () => (containsHtml ? normalizeCompactHtml(html) : ''),
    [containsHtml, html]
  );

  if (!containsHtml) {
    return (
      <View style={style}>
        <AppText variant={variant} style={textStyle}>
          {decodeHtmlEntities(html)}
        </AppText>
      </View>
    );
  }

  if (!normalizedHtml) {
    const plain = htmlToPlainText(html);
    if (!plain) return null;
    return (
      <View style={style}>
        <AppText variant={variant} style={textStyle}>
          {plain}
        </AppText>
      </View>
    );
  }

  const base = typography[variant];
  const italicFont =
    variant === 'question' ||
    variant === 'heading' ||
    variant === 'bodyStrong' ||
    variant === 'title'
      ? 'PlusJakartaSans_700Bold_Italic'
      : 'PlusJakartaSans_400Regular_Italic';

  return (
    <View style={style}>
      <RenderHTML
        contentWidth={contentWidth}
        source={{ html: normalizedHtml }}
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
          'img',
        ]}
        enableCSSInlineProcessing={false}
        baseStyle={{
          ...base,
        }}
        tagsStyles={{
          p: {
            marginTop: 0,
            marginBottom: spacing.xs,
            lineHeight: base.lineHeight,
          },
          strong: {
            fontFamily: 'PlusJakartaSans_700Bold',
          },
          b: {
            fontFamily: 'PlusJakartaSans_700Bold',
          },
          em: {
            fontFamily: italicFont,
            fontStyle: 'italic',
          },
          i: {
            fontFamily: italicFont,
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
          pre: {
            backgroundColor: colors.surfaceMuted,
            borderColor: colors.border,
            borderRadius: spacing.xs,
            borderWidth: spacing.hairline,
            padding: spacing.sm,
          },
          code: {
            backgroundColor: colors.surfaceMuted,
            fontSize: Math.max(14, base.fontSize - 2),
          },
        }}
        defaultTextProps={{
          allowFontScaling: true,
          maxFontSizeMultiplier: 1.3,
        }}
        renderersProps={{
          ol: {
            markerTextStyle: {
              color: base.color,
              fontFamily: 'PlusJakartaSans_600SemiBold',
              fontSize: base.fontSize,
              lineHeight: base.lineHeight,
            },
          },
          ul: {
            markerTextStyle: {
              color: colors.primary,
              fontFamily: 'PlusJakartaSans_700Bold',
              fontSize: base.fontSize,
              lineHeight: base.lineHeight,
            },
          },
        }}
      />
    </View>
  );
}

