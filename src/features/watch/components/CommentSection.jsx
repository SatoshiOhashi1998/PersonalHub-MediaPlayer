import CommentForm from './CommentForm.jsx'
import CommentList from './CommentList.jsx'

export default function CommentSection({ controller, onTimestampClick }) {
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
          {controller.sourceFilter !== 'local' && (
            <label className="comment-sort">
              <span>ソート</span>
              <select
                value={controller.youtubeOrder}
                onChange={(event) => controller.setYoutubeOrder(event.target.value)}
                disabled={controller.sourceFilter === 'all'}
                title={controller.sourceFilter === 'all' ? 'すべて表示では投稿日時順です' : undefined}
              >
                <option value="relevance">関連度順</option>
                <option value="time">新しい順</option>
              </select>
            </label>
          )}
        </div>
      )}

      <CommentForm
        newComment={controller.newComment}
        setNewComment={controller.setNewComment}
        editingId={controller.editingId}
        onSave={controller.saveComment}
        onCancel={controller.cancelEdit}
        disabled={controller.loading}
      />

      {controller.error && <p className="watch-error">{controller.error}</p>}

      <CommentList
        comments={controller.comments}
        onEdit={controller.startEdit}
        onDelete={controller.deleteComment}
        onTimestampClick={onTimestampClick}
        disabled={controller.loading}
        repliesByComment={controller.repliesByComment}
        expandedReplies={controller.expandedReplies}
        onToggleReplies={controller.toggleReplies}
      />

      {controller.isYouTube && controller.sourceFilter !== 'local' && controller.hasMore && (
        <div className="comment-load-more">
          <button type="button" onClick={controller.loadMore} disabled={controller.loadingMore}>
            {controller.loadingMore ? '読み込み中...' : 'YouTubeコメントをさらに読み込む'}
          </button>
        </div>
      )}
    </section>
  )
}
