import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import {
  createForumReply,
  createForumTopic,
  getForumTopic,
  getForumTopics,
  reportForumPost,
  type ForumPost,
  type ForumTopic,
} from '../api/forum';
import { ApiError } from '../api/client';
import { useAuth } from '../auth/AuthProvider';
import type { ModuleDetail } from '../api/learning';
import { AppText } from './AppText';
import { Button } from './Button';
import { Card } from './Card';
import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
import { LoadingState } from './LoadingState';
import { TextField } from './TextField';
import { colors } from '../theme/colors';
import { shadows } from '../theme/shadows';
import { spacing } from '../theme/spacing';
import {
  canReportForumPost,
  forumPageHasMore,
  getForumAccessMode,
} from '../utils/forum';

const PAGE_SIZE = 15;

type Props = {
  moduleId: number;
  moduleTitle: string;
  units: ModuleDetail['units'];
  preTestComplete: boolean;
  archived: boolean;
  topContent?: ReactNode;
};

function messageForForumError(error: unknown) {
  if (error instanceof ApiError && error.status === 429) {
    return 'Kamu terlalu sering mengirim. Tunggu sebentar lalu coba lagi.';
  }
  if (error instanceof Error) return error.message;
  return 'Terjadi kendala. Silakan coba lagi.';
}

function isForumLocked(error: unknown) {
  return error instanceof ApiError && error.code === 'forum_locked';
}

function formatCreatedAt(value?: string) {
  if (!value) return 'Waktu tidak tersedia';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function AuthorLine({ post }: { post: ForumPost }) {
  return (
    <View style={{ marginBottom: spacing.xs }}>
      <View
        style={{
          alignItems: 'center',
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: spacing.xs,
          marginBottom: 2,
        }}
      >
        <AppText variant="bodyStrong">
          {post.author?.name ?? 'Pengguna'}
        </AppText>
        {post.author?.is_teacher ? (
          <View
            style={{
              alignItems: 'center',
              backgroundColor: colors.primarySoft,
              borderColor: colors.primaryBorder,
              borderRadius: 999,
              borderWidth: spacing.hairline,
              flexDirection: 'row',
              gap: spacing.xxs,
              paddingHorizontal: spacing.sm,
              paddingVertical: 2,
            }}
          >
            <SymbolView
              name={{
                ios: 'checkmark.seal.fill',
                android: 'verified',
                web: 'verified',
              }}
              size={13}
              tintColor={colors.primary}
            />
            <AppText
              variant="caption"
              style={{
                color: colors.primary,
                fontFamily: 'PlusJakartaSans_700Bold',
                fontSize: 13,
                lineHeight: 17,
              }}
            >
              Pengajar
            </AppText>
          </View>
        ) : null}
      </View>
      <AppText variant="caption" style={{ fontSize: 13, lineHeight: 18 }}>
        {formatCreatedAt(post.created_at)}
      </AppText>
    </View>
  );
}

function ReportButton({
  post,
  userId,
  reported,
  onPress,
}: {
  post: ForumPost;
  userId: number | undefined;
  reported: boolean;
  onPress: () => void;
}) {
  if (!canReportForumPost(post, userId) && !reported) return null;
  return (
    <Pressable
      accessibilityLabel={
        reported ? 'Sudah dilaporkan' : 'Laporkan konten ini'
      }
      accessibilityRole="button"
      accessibilityState={{ disabled: reported }}
      disabled={reported}
      onPress={onPress}
      style={({ pressed }) => ({
        alignItems: 'center',
        alignSelf: 'flex-end',
        flexDirection: 'row',
        gap: spacing.xxs,
        minHeight: spacing.tapMin,
        opacity: reported ? 0.55 : pressed ? 0.75 : 1,
        paddingHorizontal: spacing.xs,
      })}
    >
      <SymbolView
        name={{ ios: 'flag.fill', android: 'flag', web: 'flag' }}
        size={15}
        tintColor={reported ? colors.textMuted : colors.danger}
      />
      <AppText
        variant="caption"
        style={{
          color: reported ? colors.textMuted : colors.danger,
          fontFamily: 'PlusJakartaSans_600SemiBold',
          fontSize: 13,
          lineHeight: 18,
        }}
      >
        {reported ? 'Sudah dilaporkan' : 'Laporkan'}
      </AppText>
    </Pressable>
  );
}

export function ModuleForum({
  moduleId,
  moduleTitle,
  units,
  preTestComplete,
  archived,
  topContent,
}: Props) {
  const { user } = useAuth();
  const [topics, setTopics] = useState<ForumPost[]>([]);
  const [listStatus, setListStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading'
  );
  const [listError, setListError] = useState('');
  const [topicPage, setTopicPage] = useState(1);
  const [topicHasMore, setTopicHasMore] = useState(false);
  const [loadingMoreTopics, setLoadingMoreTopics] = useState(false);
  const topicPaging = useRef(false);
  const [forumLocked, setForumLocked] = useState(false);

  const [activeTopicId, setActiveTopicId] = useState<number | null>(null);
  const [activeTopic, setActiveTopic] = useState<ForumTopic | null>(null);
  const [replies, setReplies] = useState<ForumPost[]>([]);
  const [replyPage, setReplyPage] = useState(1);
  const [replyHasMore, setReplyHasMore] = useState(false);
  const [loadingMoreReplies, setLoadingMoreReplies] = useState(false);
  const replyPaging = useRef(false);
  const [threadStatus, setThreadStatus] = useState<
    'loading' | 'ready' | 'error'
  >('loading');
  const [threadError, setThreadError] = useState('');

  const [showTopicForm, setShowTopicForm] = useState(false);
  const [topicContent, setTopicContent] = useState('');
  const [selectedUnitId, setSelectedUnitId] = useState<number | null>(null);
  const [isCreatingTopic, setIsCreatingTopic] = useState(false);
  const [topicFormError, setTopicFormError] = useState('');
  const [replyContent, setReplyContent] = useState('');
  const [isSendingReply, setIsSendingReply] = useState(false);
  const [replyError, setReplyError] = useState('');

  const [reportedPostIds, setReportedPostIds] = useState<Set<number>>(
    () => new Set()
  );
  const [reportTarget, setReportTarget] = useState<ForumPost | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [isReporting, setIsReporting] = useState(false);
  const [reportError, setReportError] = useState('');

  const loadTopics = useCallback(async () => {
    if (!preTestComplete) return;
    setListStatus('loading');
    setListError('');
    setForumLocked(false);
    try {
      const page = await getForumTopics(moduleId, 1, PAGE_SIZE);
      setTopics(page.data);
      setTopicPage(1);
      setTopicHasMore(forumPageHasMore(page, 1));
      setListStatus('ready');
    } catch (error) {
      if (isForumLocked(error)) {
        setForumLocked(true);
        setListStatus('ready');
        return;
      }
      setListError(messageForForumError(error));
      setListStatus('error');
    }
  }, [moduleId, preTestComplete]);

  useEffect(() => {
    void Promise.resolve().then(loadTopics);
  }, [loadTopics]);

  const loadMoreTopics = useCallback(async () => {
    if (!topicHasMore || topicPaging.current || listStatus !== 'ready') return;
    topicPaging.current = true;
    setLoadingMoreTopics(true);
    const nextPage = topicPage + 1;
    try {
      const page = await getForumTopics(moduleId, nextPage, PAGE_SIZE);
      setTopics((current) => [...current, ...page.data]);
      setTopicPage(nextPage);
      setTopicHasMore(forumPageHasMore(page, nextPage));
    } catch (error) {
      if (isForumLocked(error)) {
        setForumLocked(true);
        return;
      }
      setListError(messageForForumError(error));
    } finally {
      topicPaging.current = false;
      setLoadingMoreTopics(false);
    }
  }, [listStatus, moduleId, topicHasMore, topicPage]);

  const openTopic = useCallback(async (postId: number) => {
    setActiveTopicId(postId);
    setActiveTopic(null);
    setReplies([]);
    setReplyPage(1);
    setThreadStatus('loading');
    setThreadError('');
    try {
      const topic = await getForumTopic(postId, 1, PAGE_SIZE);
      setActiveTopic(topic);
      setReplies(topic.replies.data);
      setReplyHasMore(forumPageHasMore(topic.replies, 1));
      setThreadStatus('ready');
    } catch (error) {
      if (isForumLocked(error)) {
        setForumLocked(true);
        setActiveTopicId(null);
        return;
      }
      setThreadError(messageForForumError(error));
      setThreadStatus('error');
    }
  }, []);

  const loadMoreReplies = useCallback(async () => {
    if (
      activeTopicId === null ||
      !replyHasMore ||
      replyPaging.current ||
      threadStatus !== 'ready'
    ) {
      return;
    }
    replyPaging.current = true;
    setLoadingMoreReplies(true);
    const nextPage = replyPage + 1;
    try {
      const topic = await getForumTopic(activeTopicId, nextPage, PAGE_SIZE);
      setReplies((current) => [...current, ...topic.replies.data]);
      setActiveTopic(topic);
      setReplyPage(nextPage);
      setReplyHasMore(forumPageHasMore(topic.replies, nextPage));
    } catch (error) {
      if (isForumLocked(error)) {
        setForumLocked(true);
        return;
      }
      setThreadError(messageForForumError(error));
    } finally {
      replyPaging.current = false;
      setLoadingMoreReplies(false);
    }
  }, [activeTopicId, replyHasMore, replyPage, threadStatus]);

  const submitTopic = useCallback(async () => {
    const content = topicContent.trim();
    if (!content) {
      setTopicFormError('Tulis pertanyaan atau topik terlebih dahulu.');
      return;
    }
    setIsCreatingTopic(true);
    setTopicFormError('');
    try {
      await createForumTopic(moduleId, {
        content,
        ...(selectedUnitId === null ? {} : { unit_id: selectedUnitId }),
      });
      setShowTopicForm(false);
      setTopicContent('');
      setSelectedUnitId(null);
      await loadTopics();
    } catch (error) {
      if (isForumLocked(error)) {
        setForumLocked(true);
        return;
      }
      setTopicFormError(messageForForumError(error));
    } finally {
      setIsCreatingTopic(false);
    }
  }, [loadTopics, moduleId, selectedUnitId, topicContent]);

  const submitReply = useCallback(async () => {
    if (activeTopicId === null) return;
    const content = replyContent.trim();
    if (!content) {
      setReplyError('Tulis balasan terlebih dahulu.');
      return;
    }
    setIsSendingReply(true);
    setReplyError('');
    try {
      const response = await createForumReply(activeTopicId, content);
      setReplies((current) => [...current, response.data]);
      setActiveTopic((current) =>
        current
          ? {
              ...current,
              reply_count: (current.reply_count ?? 0) + 1,
            }
          : current
      );
      setReplyContent('');
    } catch (error) {
      if (isForumLocked(error)) {
        setForumLocked(true);
        return;
      }
      setReplyError(messageForForumError(error));
    } finally {
      setIsSendingReply(false);
    }
  }, [activeTopicId, replyContent]);

  const submitReport = useCallback(async () => {
    if (!reportTarget) return;
    const reason = reportReason.trim();
    if (!reason) {
      setReportError('Tuliskan alasan laporan terlebih dahulu.');
      return;
    }
    setIsReporting(true);
    setReportError('');
    try {
      await reportForumPost(reportTarget.id, reason);
      setReportedPostIds((current) => new Set(current).add(reportTarget.id));
      setReportTarget(null);
      setReportReason('');
      Alert.alert('Laporan terkirim', 'Terima kasih sudah membantu menjaga forum.');
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.status === 422 &&
        /sudah (tercatat|dilaporkan)/i.test(error.message)
      ) {
        setReportedPostIds((current) => new Set(current).add(reportTarget.id));
        setReportTarget(null);
        setReportReason('');
        Alert.alert('Laporan sudah tercatat', error.message);
      } else {
        setReportError(messageForForumError(error));
      }
    } finally {
      setIsReporting(false);
    }
  }, [reportReason, reportTarget]);

  const openPreTest = useCallback(() => {
    router.push({
      pathname: '/modules/[moduleId]/tests/[type]',
      params: { moduleId: String(moduleId), type: 'pre' },
    });
  }, [moduleId]);

  const accessMode = getForumAccessMode({
    preTestComplete,
    archived,
    serverLocked: forumLocked,
  });

  if (accessMode === 'locked') {
    return (
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
      >
        {topContent}
        <View
          style={{
            backgroundColor: colors.screenBackground,
            backgroundImage: colors.screenGradient,
            flex: 1,
            justifyContent: 'center',
            padding: spacing.xl,
          }}
        >
          <EmptyState
            title="Forum masih terkunci"
            description="Kerjakan pre-test sampai selesai untuk membuka forum modul ini."
          />
          <Button title="Kerjakan pre-test" onPress={openPreTest} />
        </View>
      </ScrollView>
    );
  }

  const beginReport = (post: ForumPost) => {
    setReportTarget(post);
    setReportReason('');
    setReportError('');
  };

  const renderPostCard = (post: ForumPost, isTopic: boolean) => {
    const reported = reportedPostIds.has(post.id);
    return (
      <Card>
        <AuthorLine post={post} />
        <AppText variant="body" style={{ marginBottom: spacing.xs }}>
          {isTopic ? post.content_preview ?? post.content : post.content}
        </AppText>
        {post.unit?.title ? (
          <View
            style={{
              alignItems: 'center',
              alignSelf: 'flex-start',
              backgroundColor: colors.primarySoft,
              borderColor: colors.primaryBorder,
              borderRadius: spacing.pillRadius,
              borderWidth: spacing.hairline,
              flexDirection: 'row',
              gap: spacing.xxs,
              marginBottom: spacing.xs,
              paddingHorizontal: spacing.sm,
              paddingVertical: 3,
            }}
          >
            <SymbolView
              name={{
                ios: 'book.closed.fill',
                android: 'menu_book',
                web: 'menu_book',
              }}
              size={13}
              tintColor={colors.primary}
            />
            <AppText
              variant="caption"
              style={{
                color: colors.primary,
                fontFamily: 'PlusJakartaSans_600SemiBold',
                fontSize: 13,
                lineHeight: 17,
              }}
            >
              {post.unit.title}
            </AppText>
          </View>
        ) : null}
        {isTopic ? (
          <>
            <AppText variant="caption" style={{ marginBottom: spacing.xs }}>
              {post.reply_count ?? 0} balasan
            </AppText>
            <Button
              title="Buka percakapan"
              variant="secondary"
              onPress={() => void openTopic(post.id)}
            />
          </>
        ) : null}
        <ReportButton
          post={post}
          userId={user?.id}
          reported={reported}
          onPress={() => beginReport(post)}
        />
      </Card>
    );
  };

  if (activeTopicId !== null) {
    if (threadStatus === 'loading') {
      return (
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          showsVerticalScrollIndicator={false}
        >
          {topContent}
          <View
            style={{
              backgroundColor: colors.screenBackground,
              backgroundImage: colors.screenGradient,
              flex: 1,
              justifyContent: 'center',
            }}
          >
            <LoadingState message="Memuat percakapan..." />
          </View>
        </ScrollView>
      );
    }
    if (threadStatus === 'error') {
      return (
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          showsVerticalScrollIndicator={false}
        >
          {topContent}
          <View
            style={{
              backgroundColor: colors.screenBackground,
              backgroundImage: colors.screenGradient,
              flex: 1,
              justifyContent: 'center',
              padding: spacing.xl,
            }}
          >
            <ErrorState
              message={threadError}
              onRetry={() => void openTopic(activeTopicId)}
            />
            <Button
              title="Kembali ke forum"
              variant="secondary"
              onPress={() => setActiveTopicId(null)}
            />
          </View>
        </ScrollView>
      );
    }

    return (
      <>
        <FlatList
          contentContainerStyle={{
            backgroundColor: colors.screenBackground,
            backgroundImage: colors.screenGradient,
            flexGrow: 1,
            paddingBottom: spacing.xxxl,
          }}
          data={replies}
          keyExtractor={(item, index) => `${item.id}-${index}`}
          ListEmptyComponent={
            <View style={{ paddingHorizontal: spacing.xl }}>
              <EmptyState
                title="Belum ada balasan"
                description="Jadilah orang pertama yang membantu menjawab."
              />
            </View>
          }
          ListFooterComponent={
            <View style={{ paddingHorizontal: spacing.xl }}>
              {loadingMoreReplies ? (
                <LoadingState message="Memuat balasan..." />
              ) : null}
              {threadError ? (
                <AppText accessibilityRole="alert" style={{ color: colors.danger }}>
                  {threadError}
                </AppText>
              ) : null}
              {activeTopic && accessMode === 'open' ? (
                <View style={{ marginTop: spacing.md }}>
                  <TextField
                    label="Balasan"
                    multiline
                    maxLength={1000}
                    numberOfLines={4}
                    placeholder="Tulis balasan dengan bahasa yang sopan"
                    value={replyContent}
                    onChangeText={setReplyContent}
                  />
                  {replyError ? (
                    <AppText
                      accessibilityRole="alert"
                      style={{ color: colors.danger, marginBottom: spacing.xs }}
                    >
                      {replyError}
                    </AppText>
                  ) : null}
                  <Button
                    title="Kirim balasan"
                    loading={isSendingReply}
                    disabled={replyContent.trim().length === 0}
                    onPress={() => void submitReply()}
                  />
                </View>
              ) : accessMode === 'read-only' ? (
                <AppText variant="body" style={{ marginTop: spacing.md }}>
                  Modul diarsipkan. Forum hanya bisa dibaca.
                </AppText>
              ) : null}
              {replyHasMore ? (
                <Button
                  title="Muat balasan berikutnya"
                  variant="secondary"
                  loading={loadingMoreReplies}
                  onPress={() => void loadMoreReplies()}
                />
              ) : null}
            </View>
          }
          ListHeaderComponent={
            <View>
              {topContent}
              <View style={{ paddingHorizontal: spacing.xl }}>
                <Button
                  title="Kembali ke forum"
                  variant="text"
                  onPress={() => setActiveTopicId(null)}
                />
                {accessMode === 'read-only' ? (
                  <Card>
                    <AppText variant="body">
                      Modul diarsipkan. Forum hanya bisa dibaca.
                    </AppText>
                  </Card>
                ) : null}
                {activeTopic ? (
                  <Card>
                    <AuthorLine post={activeTopic} />
                    <AppText variant="body">
                      {activeTopic.content}
                    </AppText>
                    {activeTopic.unit?.title ? (
                      <View
                        style={{
                          alignItems: 'center',
                          alignSelf: 'flex-start',
                          backgroundColor: colors.primarySoft,
                          borderColor: colors.primaryBorder,
                          borderRadius: spacing.pillRadius,
                          borderWidth: spacing.hairline,
                          flexDirection: 'row',
                          gap: spacing.xxs,
                          marginTop: spacing.xs,
                          paddingHorizontal: spacing.sm,
                          paddingVertical: 3,
                        }}
                      >
                        <SymbolView
                          name={{
                            ios: 'book.closed.fill',
                            android: 'menu_book',
                            web: 'menu_book',
                          }}
                          size={13}
                          tintColor={colors.primary}
                        />
                        <AppText
                          variant="caption"
                          style={{
                            color: colors.primary,
                            fontFamily: 'PlusJakartaSans_600SemiBold',
                            fontSize: 13,
                            lineHeight: 17,
                          }}
                        >
                          {activeTopic.unit.title}
                        </AppText>
                      </View>
                    ) : null}
                    <ReportButton
                      post={activeTopic}
                      userId={user?.id}
                      reported={reportedPostIds.has(activeTopic.id)}
                      onPress={() => beginReport(activeTopic)}
                    />
                  </Card>
                ) : null}
                <AppText variant="heading" style={{ marginBottom: spacing.sm }}>
                  Balasan
                </AppText>
              </View>
            </View>
          }
          onEndReached={() => void loadMoreReplies()}
          onEndReachedThreshold={0.4}
          renderItem={({ item }) => (
            <View style={{ paddingHorizontal: spacing.xl }}>
              {renderPostCard(item, false)}
            </View>
          )}
          showsVerticalScrollIndicator={false}
        />
        <ReportDialog
          visible={reportTarget !== null}
          reason={reportReason}
          error={reportError}
          loading={isReporting}
          onReasonChange={setReportReason}
          onClose={() => setReportTarget(null)}
          onSubmit={() => void submitReport()}
        />
      </>
    );
  }

  if (listStatus === 'loading') {
    return (
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
      >
        {topContent}
        <View
          style={{
            backgroundColor: colors.screenBackground,
            backgroundImage: colors.screenGradient,
            flex: 1,
            justifyContent: 'center',
          }}
        >
          <LoadingState message="Memuat forum..." />
        </View>
      </ScrollView>
    );
  }
  if (listStatus === 'error') {
    return (
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
      >
        {topContent}
        <View
          style={{
            backgroundColor: colors.screenBackground,
            backgroundImage: colors.screenGradient,
            flex: 1,
            justifyContent: 'center',
            padding: spacing.xl,
          }}
        >
          <ErrorState message={listError} onRetry={() => void loadTopics()} />
        </View>
      </ScrollView>
    );
  }

  return (
    <>
      <FlatList
        contentContainerStyle={{
          backgroundColor: colors.screenBackground,
          backgroundImage: colors.screenGradient,
          flexGrow: 1,
          paddingBottom: spacing.xxxl,
        }}
        data={topics}
        keyExtractor={(item, index) => `${item.id}-${index}`}
        ListEmptyComponent={
          <View style={{ paddingHorizontal: spacing.xl }}>
            <EmptyState
              title="Belum ada topik"
              description="Mulai diskusi dengan mengajukan pertanyaan tentang modul ini."
            />
          </View>
        }
        ListFooterComponent={
          <View style={{ paddingHorizontal: spacing.xl }}>
            {loadingMoreTopics ? (
              <LoadingState message="Memuat topik..." />
            ) : null}
            {listError ? (
              <AppText accessibilityRole="alert" style={{ color: colors.danger }}>
                {listError}
              </AppText>
            ) : null}
            {topicHasMore ? (
              <Button
                title="Muat topik berikutnya"
                variant="secondary"
                loading={loadingMoreTopics}
                onPress={() => void loadMoreTopics()}
              />
            ) : null}
          </View>
        }
        ListHeaderComponent={
          <View>
            {topContent}
            <View style={{ paddingHorizontal: spacing.xl }}>
              <AppText variant="heading" style={{ marginBottom: spacing.sm }}>
                Diskusi modul
              </AppText>
              {accessMode === 'read-only' ? (
                <Card>
                  <AppText variant="body">
                    Modul diarsipkan. Forum hanya bisa dibaca dan topik baru tidak dapat dibuat.
                  </AppText>
                </Card>
              ) : (
                <Button
                  title="Mulai Percakapan"
                  onPress={() => {
                    setTopicFormError('');
                    setShowTopicForm(true);
                  }}
                />
              )}
            </View>
          </View>
        }
        onEndReached={() => void loadMoreTopics()}
        onEndReachedThreshold={0.4}
        renderItem={({ item }) => (
          <View style={{ paddingHorizontal: spacing.xl }}>
            {renderPostCard(item, true)}
          </View>
        )}
        showsVerticalScrollIndicator={false}
      />
      <TopicDialog
        visible={showTopicForm}
        units={units}
        content={topicContent}
        selectedUnitId={selectedUnitId}
        error={topicFormError}
        loading={isCreatingTopic}
        onContentChange={setTopicContent}
        onUnitChange={setSelectedUnitId}
        onClose={() => setShowTopicForm(false)}
        onSubmit={() => void submitTopic()}
      />
      <ReportDialog
        visible={reportTarget !== null}
        reason={reportReason}
        error={reportError}
        loading={isReporting}
        onReasonChange={setReportReason}
        onClose={() => setReportTarget(null)}
        onSubmit={() => void submitReport()}
      />
    </>
  );
}

function TopicDialog({
  visible,
  units,
  content,
  selectedUnitId,
  error,
  loading,
  onContentChange,
  onUnitChange,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  units: ModuleDetail['units'];
  content: string;
  selectedUnitId: number | null;
  error: string;
  loading: boolean;
  onContentChange: (value: string) => void;
  onUnitChange: (value: number | null) => void;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const [unitDropdownOpen, setUnitDropdownOpen] = useState(false);

  const sortedUnits = useMemo(
    () => [...units].sort((a, b) => a.sequence_order - b.sequence_order),
    [units]
  );

  const selectedUnit = useMemo(
    () => sortedUnits.find((unit) => unit.id === selectedUnitId) ?? null,
    [selectedUnitId, sortedUnits]
  );

  const handleClose = () => {
    setUnitDropdownOpen(false);
    onClose();
  };

  const handleSubmit = () => {
    setUnitDropdownOpen(false);
    onSubmit();
  };

  const isDropdownOpen = visible && unitDropdownOpen;

  return (
    <Modal
      animationType="fade"
      onRequestClose={handleClose}
      transparent
      visible={visible}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <View
          accessibilityViewIsModal
          style={{
            backgroundColor: colors.scrim,
            flex: 1,
            justifyContent: 'flex-end',
          }}
        >
          <View
            style={{
              backgroundColor: colors.surface,
              borderTopLeftRadius: spacing.sheetRadius,
              borderTopRightRadius: spacing.sheetRadius,
              maxHeight: '90%',
              paddingBottom: spacing.xxl,
              paddingHorizontal: spacing.xl,
              paddingTop: spacing.lg,
            }}
          >
            <View
              style={{
                alignSelf: 'center',
                backgroundColor: colors.border,
                borderRadius: spacing.pillRadius,
                height: 4,
                marginBottom: spacing.md,
                width: 40,
              }}
            />
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <AppText variant="heading" style={{ marginBottom: spacing.md }}>
                Mulai Percakapan
              </AppText>
              <TextField
                label="Pertanyaan atau topik"
                multiline
                maxLength={1000}
                numberOfLines={4}
                placeholder="Tulis pertanyaan tentang materi"
                value={content}
                onChangeText={onContentChange}
              />

              <View style={{ marginBottom: spacing.md }}>
                <AppText
                  variant="bodyStrong"
                  style={{ marginBottom: spacing.xxs }}
                >
                  Tautkan ke unit (opsional)
                </AppText>
                <Pressable
                  accessibilityHint="Pilih unit untuk ditautkan ke percakapan"
                  accessibilityLabel={
                    selectedUnit
                      ? `Tautkan ke unit: Unit ${selectedUnit.sequence_order}, ${selectedUnit.title}`
                      : 'Tautkan ke unit: Tidak ditautkan'
                  }
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isDropdownOpen }}
                  onPress={() => setUnitDropdownOpen((open) => !open)}
                  style={({ pressed }) => ({
                    alignItems: 'center',
                    backgroundColor: colors.surface,
                    borderColor: isDropdownOpen
                      ? colors.primary
                      : colors.border,
                    borderRadius: spacing.inputRadius,
                    borderWidth: 1,
                    flexDirection: 'row',
                    gap: spacing.xs,
                    justifyContent: 'space-between',
                    minHeight: spacing.tapMin,
                    opacity: pressed ? 0.88 : 1,
                    paddingHorizontal: spacing.sm,
                    paddingVertical: spacing.xs,
                  })}
                >
                  <AppText
                    numberOfLines={1}
                    variant="body"
                    style={{
                      color: selectedUnit ? colors.text : colors.textMuted,
                      flex: 1,
                    }}
                  >
                    {selectedUnit
                      ? `Unit ${selectedUnit.sequence_order} · ${selectedUnit.title}`
                      : 'Tidak ditautkan'}
                  </AppText>
                  <SymbolView
                    name={
                      isDropdownOpen
                        ? {
                            ios: 'chevron.up',
                            android: 'expand_less',
                            web: 'expand_less',
                          }
                        : {
                            ios: 'chevron.down',
                            android: 'expand_more',
                            web: 'expand_more',
                          }
                    }
                    size={20}
                    tintColor={
                      isDropdownOpen ? colors.primary : colors.textMuted
                    }
                  />
                </Pressable>

                {isDropdownOpen ? (
                  <View
                    style={{
                      backgroundColor: colors.surface,
                      borderColor: colors.primaryBorder,
                      borderRadius: spacing.inputRadius,
                      borderWidth: spacing.hairline,
                      marginTop: spacing.xs,
                      maxHeight: 200,
                      overflow: 'hidden',
                      ...shadows.card,
                    }}
                  >
                    <ScrollView
                      keyboardShouldPersistTaps="handled"
                      nestedScrollEnabled
                      showsVerticalScrollIndicator
                    >
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{
                          selected: selectedUnitId === null,
                        }}
                        onPress={() => {
                          onUnitChange(null);
                          setUnitDropdownOpen(false);
                        }}
                        style={({ pressed }) => ({
                          alignItems: 'center',
                          backgroundColor:
                            selectedUnitId === null
                              ? colors.primarySoft
                              : colors.surface,
                          borderBottomColor: colors.border,
                          borderBottomWidth:
                            sortedUnits.length > 0 ? spacing.hairline : 0,
                          flexDirection: 'row',
                          gap: spacing.xs,
                          justifyContent: 'space-between',
                          minHeight: spacing.tapMin,
                          opacity: pressed ? 0.85 : 1,
                          paddingHorizontal: spacing.sm,
                          paddingVertical: spacing.xs,
                        })}
                      >
                        <AppText
                          variant="body"
                          style={{
                            color:
                              selectedUnitId === null
                                ? colors.primary
                                : colors.text,
                            flex: 1,
                            fontFamily:
                              selectedUnitId === null
                                ? 'PlusJakartaSans_600SemiBold'
                                : 'PlusJakartaSans_400Regular',
                          }}
                        >
                          Tidak ditautkan
                        </AppText>
                        {selectedUnitId === null ? (
                          <SymbolView
                            name={{
                              ios: 'checkmark',
                              android: 'check',
                              web: 'check',
                            }}
                            size={18}
                            tintColor={colors.primary}
                          />
                        ) : null}
                      </Pressable>

                      {sortedUnits.map((unit, index) => {
                        const selected = selectedUnitId === unit.id;
                        const isLast = index === sortedUnits.length - 1;
                        return (
                          <Pressable
                            key={unit.id}
                            accessibilityRole="button"
                            accessibilityState={{ selected }}
                            onPress={() => {
                              onUnitChange(unit.id);
                              setUnitDropdownOpen(false);
                            }}
                            style={({ pressed }) => ({
                              alignItems: 'center',
                              backgroundColor: selected
                                ? colors.primarySoft
                                : colors.surface,
                              borderBottomColor: colors.border,
                              borderBottomWidth: isLast ? 0 : spacing.hairline,
                              flexDirection: 'row',
                              gap: spacing.xs,
                              justifyContent: 'space-between',
                              minHeight: spacing.tapMin,
                              opacity: pressed ? 0.85 : 1,
                              paddingHorizontal: spacing.sm,
                              paddingVertical: spacing.xs,
                            })}
                          >
                            <AppText
                              numberOfLines={2}
                              variant="body"
                              style={{
                                color: selected ? colors.primary : colors.text,
                                flex: 1,
                                fontFamily: selected
                                  ? 'PlusJakartaSans_600SemiBold'
                                  : 'PlusJakartaSans_400Regular',
                              }}
                            >
                              Unit {unit.sequence_order} · {unit.title}
                            </AppText>
                            {selected ? (
                              <SymbolView
                                name={{
                                  ios: 'checkmark',
                                  android: 'check',
                                  web: 'check',
                                }}
                                size={18}
                                tintColor={colors.primary}
                              />
                            ) : null}
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                  </View>
                ) : null}
              </View>

              {error ? (
                <AppText
                  accessibilityRole="alert"
                  style={{ color: colors.danger, marginBottom: spacing.xs }}
                >
                  {error}
                </AppText>
              ) : null}
              <Button
                title="Kirim percakapan"
                loading={loading}
                disabled={content.trim().length === 0}
                onPress={handleSubmit}
              />
              <Button
                title="Batal"
                variant="secondary"
                disabled={loading}
                onPress={handleClose}
              />
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function ReportDialog({
  visible,
  reason,
  error,
  loading,
  onReasonChange,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  reason: string;
  error: string;
  loading: boolean;
  onReasonChange: (value: string) => void;
  onClose: () => void;
  onSubmit: () => void;
}) {
  return (
    <Modal
      animationType="fade"
      onRequestClose={onClose}
      transparent
      visible={visible}
    >
      <View
        accessibilityViewIsModal
        style={{
          backgroundColor: colors.scrim,
          flex: 1,
          justifyContent: 'flex-end',
        }}
      >
        <View
          style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: spacing.sheetRadius,
            borderTopRightRadius: spacing.sheetRadius,
            paddingBottom: spacing.xxl,
            paddingHorizontal: spacing.xl,
            paddingTop: spacing.lg,
          }}
        >
          <View
            style={{
              alignSelf: 'center',
              backgroundColor: colors.border,
              borderRadius: 999,
              height: 4,
              marginBottom: spacing.md,
              width: 40,
            }}
          />
          <AppText variant="heading" style={{ marginBottom: spacing.sm }}>
            Laporkan posting
          </AppText>
          <TextField
            label="Alasan laporan"
            multiline
            maxLength={1000}
            numberOfLines={4}
            placeholder="Jelaskan alasanmu"
            value={reason}
            onChangeText={onReasonChange}
          />
          {error ? (
            <AppText
              accessibilityRole="alert"
              style={{ color: colors.danger, marginBottom: spacing.xs }}
            >
              {error}
            </AppText>
          ) : null}
          <Button
            title="Kirim laporan"
            loading={loading}
            disabled={reason.trim().length === 0}
            onPress={onSubmit}
          />
          <Button
            title="Batal"
            variant="secondary"
            disabled={loading}
            onPress={onClose}
          />
        </View>
      </View>
    </Modal>
  );
}
