export default function CommentForm({
  newComment,
  setNewComment,
  editingId,
  onSave,
  onCancel,
  disabled,
  isYouTube,
  isLive,
  timestamp,
  onInsertTimestamp,
}) {
  return (
    <div className="comment-input-area">
      <textarea
        value={newComment}
        onChange={(event) => setNewComment(event.target.value)}
        placeholder={editingId ? 'コメントを編集...' : 'コメントを追加...'}
        disabled={disabled}
      />
      {isYouTube && (
        <div className="comment-timestamp-tools">
          {isLive && (
            <div className="comment-live-status" aria-live="off">
              <span className="comment-live-badge">LIVE</span>
              <span>配信開始から {timestamp} 経過</span>
            </div>
          )}
          <button
            type="button"
            className="comment-timestamp-button"
            onClick={onInsertTimestamp}
            disabled={disabled}
            title="現在の再生位置をコメント末尾に追加"
          >
            ◷ タイムスタンプを挿入（{timestamp}）
          </button>
        </div>
      )}
      <div className="comment-form-actions">
        <button onClick={onSave} disabled={disabled}>
          {editingId ? '更新' : '投稿'}
        </button>
        {editingId && (
          <button onClick={onCancel} disabled={disabled} className="secondary-button">
            キャンセル
          </button>
        )}
      </div>
    </div>
  )
}
