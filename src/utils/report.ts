import { supabase } from '../services/supabase';
import { toast } from '../components/Toast';
import { appAlert } from '../components/Dialog';

export type ReportTargetType =
  | 'worry' | 'worry_comment' | 'tmi' | 'book_review'
  | 'game_friend' | 'game_tip' | 'fashion_post' | 'tip'
  | 'post_comment' | 'hotplace' | 'manga' | 'balance_comment'
  | 'debate_post' | 'debate_comment';

async function submitReport(
  targetType: ReportTargetType,
  targetId: string,
  reason: string,
) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    toast('로그인이 필요해요.', 'error');
    return;
  }

  const { error } = await supabase.from('reports').insert({
    reporter_id: user.id,
    target_type: targetType,
    target_id: targetId,
    reason,
  });

  if (error) {
    if (error.code === '23505') {
      toast('이미 신고한 게시글이에요.', 'error');
    } else {
      toast('신고 접수에 실패했어요. 다시 시도해주세요.', 'error');
    }
    return;
  }

  toast('신고했어요. 검토 후 조치할게요');
}

export function showReportDialog(targetType: ReportTargetType, targetId: string) {
  appAlert(
    '신고하기',
    '신고 사유를 선택해주세요.',
    [
      { text: '욕설/비하', onPress: () => submitReport(targetType, targetId, '욕설/비하') },
      { text: '스팸/광고', onPress: () => submitReport(targetType, targetId, '스팸/광고') },
      { text: '부적절한 콘텐츠', onPress: () => submitReport(targetType, targetId, '부적절한 콘텐츠') },
      { text: '개인정보 노출', onPress: () => submitReport(targetType, targetId, '개인정보 노출') },
      { text: '취소', style: 'cancel' },
    ],
  );
}
