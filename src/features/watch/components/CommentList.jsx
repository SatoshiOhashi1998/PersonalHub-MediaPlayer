import { parseCommentContent } from '../../../utils/commentParser.js'

function CommentBody({ comment, onTimestampClick }) {
  return parseCommentContent(comment.content || '').map((token, index) => {
    if (token.type === 'link') {
      return (
        <a
          key={`${comment.id}-link-${index}`}
          href={token.href}
          target="_blank"
          rel="noopener noreferrer"
          className="comment-link"
        >
          {token.value}
        </a>
      )
    }
    if (token.type === 'timestamp') {
      return (
        <button
          key={`${comment.id}-timestamp-${index}`}
          type="button"
          className="timestamp"
          onClick={() => onTimestampClick(token.seconds)}
        >
          {token.value}
        </button>
      )
    }
    return <span key={`${comment.id}-text-${index}`}>{token.value}</span>
  })
}

export default function CommentList({
  comments,
  onEdit,
  onDelete,
  onTimestampClick,
  disabled,
  repliesByComment = {},
  expandedReplies = {},
  onToggleReplies,
}) {
  return (
    <div className="comments-section">
      <h3>{comments.length} 件のコメント</h3>
      <div className="comments-list">
        {comments.map((comment) => {
          const isYouTube = comment.source === 'youtube'
          const replies = repliesByComment[comment.id] || []
          return (
            <article key={`${comment.source || 'local'}-${comment.id}`} className="comment-item">
              <div className="comment-content">
                {isYouTube && (
                  <div className="youtube-comment-author">
                    {comment.author_profile_image_url && (
                      <img src={comment.author_profile_image_url} alt="" loading="lazy" />
                    )}
                    <strong>{comment.author_name || 'YouTubeユーザー'}</strong>
                  </div>
                )}
                <div className="comment-text">
                  <CommentBody comment={comment} onTimestampClick={onTimestampClick} />
                </div>
                <div className="comment-meta">
                  <small className={`comment-type ${isYouTube ? 'comment-type-youtube' : ''}`}>
                    {isYouTube ? 'YouTube' : comment.media_type || 'ローカル'}
                  </small>
                  <small className="comment-date">
                    {comment.created_at ? new Date(comment.created_at).toLocaleString() : ''}
                  </small>
                  {isYouTube && Number(comment.like_count) > 0 && (
                    <small className="comment-date">👍 {comment.like_count}</small>
                  )}
                </div>
                {isYouTube && Number(comment.reply_count) > 0 && (
                  <div className="youtube-replies">
                    <button
                      type="button"
                      onClick={() => onToggleReplies?.(comment)}
                      disabled={disabled}
                    >
                      {expandedReplies[comment.id] ? '返信を閉じる' : `返信 ${comment.reply_count} 件を表示`}
                    </button>
                    {expandedReplies[comment.id] && (
                      <div className="youtube-replies-list">
                        {replies.map((reply) => (
                          <article key={reply.comment_id} className="youtube-reply">
                            <strong>{reply.author_name || 'YouTubeユーザー'}</strong>
                            <p>{reply.text_display || reply.text_original || ''}</p>
                            <small>{reply.published_at ? new Date(reply.published_at).toLocaleString() : ''}</small>
                          </article>
                        ))}
                        {!replies.length && <small>返信はありません。</small>}
                      </div>
                    )}
                  </div>
                )}
              </div>
              {!isYouTube && (
                <div className="comment-actions">
                  <button onClick={() => onEdit(comment)} disabled={disabled}>編集</button>
                  <button onClick={() => onDelete(comment.id)} disabled={disabled}>削除</button>
                </div>
              )}
            </article>
          )
        })}
      </div>
    </div>
  )
}
