import CommentForm from './CommentForm.jsx'
import CommentList from './CommentList.jsx'

export default function CommentSection({
  controller,
  onTimestampClick,
  timestamp,
  isLive,
}) {
  const insertTimestamp = () => {
    const timestampText = `${timestamp} `
    controller.setNewComment((current) =>
      current ? current + String.fromCharCode(10) + timestampText : timestampText,
    )
  }

  return (
    <section>
      {controller.isYouTube && (
        <div className="comment-toolbar">
          <div className="comment-source-filters" role="group" aria-label="コメントの種類">
            {[
              ['all', 'すべて'],
              ['youtube', 'YouTube'],
              ['local', 'ローカル'],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={controller.sourceFilter === value ? 'active' : ''}
                onClick={() => controller.setSourceFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="comment-toolbar-actions">
            {controller.sourceFilter !== 'local' && controller.canFetchYouTubeComments && (
              <label className="comment-sort">
                <span>YouTubeの並び順</span>
                <select
                  value={controller.youtubeOrder}
                  onChange={(event) => controller.setYoutubeOrder(event.target.value)}
                >
                  <option value="relevance">関連度順</option>
                  <option value="time">新しい順</option>
                </select>
              </label>
            )}
            {isLive ? (
              <button
                type="button"
                className="comment-timestamp-button"
                onClick={insertTimestamp}
                disabled={controller.loading}
                title="配信開始からの経過時間をコメント末尾に追加"
              >
                ◷ タイムスタンプを挿入（{timestamp}）
              </button>
            ) : controller.sourceFilter !== 'local' && controller.canFetchYouTubeComments ? (
              <button
                type="button"
                className="comment-fetch-button"
                onClick={controller.loadYouTubeComments}
                disabled={controller.loadingYouTube}
              >
                {controller.loadingYouTube
                  ? 'YouTubeコメントを取得中...'
                  : 'YouTubeコメントを取得'}
              </button>
            ) : null}
          </div>
        </div>
      )}

      <CommentForm
        newComment={controller.newComment}
        setNewComment={controller.setNewComment}
        editingId={controller.editingId}
        onSave={controller.saveComment}
        onCancel={controller.cancelEdit}
        disabled={controller.loading}
        isYouTube={controller.isYouTube}
        isLive={isLive}
        timestamp={timestamp}
      />

      {controller.error && <p className="watch-error">{controller.error}</p>}

      <CommentList
        comments={controller.comments}
        onEdit={controller.startEdit}
        onDelete={controller.deleteComment}
        onTimestampClick={onTimestampClick}
        disabled={controller.loading || controller.loadingYouTube}
        repliesByComment={controller.repliesByComment}
        expandedReplies={controller.expandedReplies}
        onToggleReplies={controller.toggleReplies}
      />

      {controller.isYouTube && controller.canFetchYouTubeComments && controller.sourceFilter !== 'local' && controller.youtubeLoaded && controller.hasMore && (
        <div className="comment-load-more">
          <button type="button" onClick={controller.loadMore} disabled={controller.loadingMore}>
            {controller.loadingMore ? '読み込み中...' : 'YouTubeコメントをさらに読み込む'}
          </button>
        </div>
      )}
    </section>
  )
}
