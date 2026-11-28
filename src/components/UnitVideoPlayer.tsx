import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import YoutubePlayer, {
  PLAYER_STATES,
  type YoutubeIframeRef,
} from 'react-native-youtube-iframe';
import type { WebViewNavigation } from 'react-native-webview';
import type { LearningUnit } from '../api/learning';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';

const YOUTUBE_IFRAME_URL =
  'https://lonelycpp.github.io/react-native-youtube-iframe/iframe_v2.html';

function allowIframeNavigation(request: WebViewNavigation) {
  const documentUrl = request.mainDocumentURL || request.url;
  return (
    documentUrl === 'about:blank' ||
    documentUrl.startsWith(YOUTUBE_IFRAME_URL)
  );
}

export type UnitVideoPlayerHandle = {
  pauseAndGetPosition: () => Promise<number>;
};

type Props = {
  source: LearningUnit['video'];
  initialPosition: number;
  onPositionChange: (seconds: number) => void;
  onPlaybackEnd: () => void;
  onError: (message: string) => void;
};

export const UnitVideoPlayer = forwardRef<UnitVideoPlayerHandle, Props>(
  function UnitVideoPlayer(props, ref) {
    if (props.source.type === 'youtube') {
      return <YouTubeVideo ref={ref} {...props} videoId={props.source.video_id} />;
    }
    return <FileVideo ref={ref} {...props} url={props.source.url} />;
  }
);

const YouTubeVideo = forwardRef<
  UnitVideoPlayerHandle,
  Props & { videoId: string }
>(function YouTubeVideo(
  { videoId, initialPosition, onPositionChange, onPlaybackEnd, onError },
  ref
) {
  const playerRef = useRef<YoutubeIframeRef>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [width, setWidth] = useState(0);

  const readPosition = useCallback(async () => {
    try {
      const position = await playerRef.current?.getCurrentTime();
      if (position !== undefined && Number.isFinite(position)) {
        onPositionChange(position);
      }
    } catch {
      // Playback remains available if a progress read briefly fails.
    }
  }, [onPositionChange]);

  const stopTimer = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  }, []);

  const handleStateChange = useCallback(
    (state: PLAYER_STATES) => {
      if (state === PLAYER_STATES.PLAYING) {
        setIsPlaying(true);
        stopTimer();
        timer.current = setInterval(() => void readPosition(), 10000);
        return;
      }

      if (state === PLAYER_STATES.BUFFERING) return;

      setIsPlaying(false);
      stopTimer();
      void readPosition();
      if (state === PLAYER_STATES.ENDED) onPlaybackEnd();
    },
    [onPlaybackEnd, readPosition, stopTimer]
  );

  const handleReady = useCallback(() => {
    playerRef.current?.seekTo(Math.max(0, initialPosition), true);
  }, [initialPosition]);

  useImperativeHandle(
    ref,
    () => ({
      async pauseAndGetPosition() {
        setIsPlaying(false);
        try {
          return (await playerRef.current?.getCurrentTime()) ?? initialPosition;
        } catch {
          return initialPosition;
        }
      },
    }),
    [initialPosition]
  );

  useEffect(() => stopTimer, [stopTimer]);

  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    setWidth(event.nativeEvent.layout.width);
  }, []);

  // FR-S07, AC-16: keep iframe navigation inside the embedded player.
  return (
    <View onLayout={handleLayout} style={styles.videoFrame}>
      {width > 0 ? (
        <YoutubePlayer
          ref={playerRef}
          height={(width * 9) / 16}
          width={width}
          videoId={videoId}
          play={isPlaying}
          onReady={handleReady}
          onChangeState={handleStateChange}
          onError={() => onError('Video tidak dapat diputar.')}
          initialPlayerParams={{ controls: true, start: initialPosition }}
          webViewProps={{ onShouldStartLoadWithRequest: allowIframeNavigation }}
          viewContainerStyle={styles.player}
          webViewStyle={styles.player}
        />
      ) : null}
    </View>
  );
});

const FileVideo = forwardRef<
  UnitVideoPlayerHandle,
  Props & { url: string }
>(function FileVideo(
  { url, initialPosition, onPositionChange, onPlaybackEnd, onError },
  ref
) {
  const initialPositionRef = useRef(Math.max(0, initialPosition));
  const hasRestoredPosition = useRef(false);
  const player = useVideoPlayer(url, (videoPlayer) => {
    videoPlayer.timeUpdateEventInterval = 10;
    videoPlayer.currentTime = initialPositionRef.current;
    videoPlayer.allowsExternalPlayback = false;
  });
  const callbacks = useRef({ onError, onPlaybackEnd, onPositionChange });
  callbacks.current = { onError, onPlaybackEnd, onPositionChange };

  useImperativeHandle(
    ref,
    () => ({
      async pauseAndGetPosition() {
        player.pause();
        return Math.max(0, Math.floor(player.currentTime));
      },
    }),
    [player]
  );

  useEffect(() => {
    const sourceLoad = player.addListener('sourceLoad', () => {
      if (hasRestoredPosition.current) return;
      player.currentTime = initialPositionRef.current;
      hasRestoredPosition.current = true;
    });
    const timeUpdate = player.addListener('timeUpdate', ({ currentTime }) => {
      callbacks.current.onPositionChange(currentTime);
    });
    const playingChange = player.addListener(
      'playingChange',
      ({ isPlaying }) => {
        if (!isPlaying) {
          callbacks.current.onPositionChange(player.currentTime);
        }
      }
    );
    const playbackEnd = player.addListener('playToEnd', () => {
      callbacks.current.onPositionChange(player.currentTime);
      callbacks.current.onPlaybackEnd();
    });
    const statusChange = player.addListener(
      'statusChange',
      ({ status, error }) => {
        if (status === 'error') {
          callbacks.current.onError(
            error?.message ?? 'Video tidak dapat diputar.'
          );
        }
      }
    );

    if (player.status === 'error') {
      callbacks.current.onError('Video tidak dapat diputar.');
    }

    return () => {
      sourceLoad.remove();
      timeUpdate.remove();
      playingChange.remove();
      playbackEnd.remove();
      statusChange.remove();
    };
  }, [player]);

  return (
    <View style={styles.videoFrame}>
      <VideoView
        player={player}
        style={styles.player}
        contentFit="contain"
        nativeControls
        fullscreenOptions={{ enable: true }}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  videoFrame: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: colors.text,
    borderRadius: spacing.cardRadius,
    overflow: 'hidden',
  },
  player: {
    width: '100%',
    height: '100%',
  },
});
