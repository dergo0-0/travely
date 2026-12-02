import { useEffect, useState, type FormEvent } from 'react';
import Icon from '../../shared/ui/Icon';
import { getCityPost, type CityPost } from '../../shared/api/cityContent';
import { addComment, getComments, type PostComment } from '../../shared/api/comments';
import './PostPage.css';

type Props = { id: number; city: string; username: string | null; userId: number | null };

export default function PostPage({ id, city, username, userId }: Props) {
  const [post, setPost] = useState<CityPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [comments, setComments] = useState<PostComment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState<PostComment | null>(null);
  const [commentError, setCommentError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    setPost(null);
    void getCityPost(id, controller.signal)
      .then(setPost)
      .catch((cause: unknown) => { if (!(cause instanceof Error && cause.name === 'AbortError')) setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id]);
  useEffect(() => {
    const controller = new AbortController();
    setComments([]);
    setCommentError('');
    setReplyTo(null);
    void getComments(id, controller.signal).then(setComments).catch((cause: unknown) => {
      if (!controller.signal.aborted && !(cause instanceof Error && cause.name === 'AbortError')) setCommentError('Не вдалося завантажити відповіді.');
    });
    return () => controller.abort();
  }, [id]);

  async function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!commentText.trim()) return;
    setSaving(true); setCommentError('');
    try {
      const comment = await addComment(id, commentText.trim(), replyTo?.id);
      setComments((current) => [...current, comment]); setCommentText(''); setReplyTo(null);
    } catch (cause) { setCommentError(cause instanceof Error ? cause.message : 'Не вдалося додати відповідь.'); }
    finally { setSaving(false); }
  }

  const backHref = `#collection?city=${encodeURIComponent(post?.city || city || 'Токіо')}`;
  return <main className="post-page">
    <nav className="post-breadcrumb" aria-label="Шлях сторінки"><a href="#home">Головна</a><Icon name="chevron-right" /><a href={backHref}>{post?.city || city || 'Підбірка'}</a><Icon name="chevron-right" /><span>{post?.title || 'Пост'}</span></nav>
    {loading && <p className="post-page-state">Завантажуємо пост…</p>}
    {error && <div className="post-page-state"><p>Не вдалося відкрити пост.</p><a href={backHref}>Повернутися до підбірки</a></div>}
    {post && <article>
      <header className={`post-hero${post.image ? '' : ' no-image'}`}>
        {post.image && <img src={post.image} alt="" />}
        <h1>{post.title}</h1>
      </header>
      <div className="post-byline">{post.author_avatar ? <img className="post-avatar" src={post.author_avatar} alt="" /> : <span className="post-avatar" aria-hidden="true">{post.author.slice(0, 1).toLocaleUpperCase('uk')}</span>}<div><strong><a href={`#profile?user=${post.author_id}`}>{post.author}</a></strong><span>{new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(post.created_at))} · {post.city}</span></div></div>
      <div className="post-body">{post.body.split(/\n\n+/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>
      <footer className="post-footer"><a href={backHref}><Icon name="arrow-left" /> Повернутися до підбірки</a>{userId === post.author_id && <a href={`${backHref}&editPost=${post.id}`}>Редагувати пост</a>}</footer>
      <section className="post-comments" aria-label="Відповіді на пост"><h2>Відповіді · {comments.length}</h2>
        {comments.filter((comment) => !comment.parent).map((comment) => <div className="post-comment" key={comment.id}><p><a href={`#profile?user=${comment.author_id}`}>{comment.author}</a><small>{new Intl.DateTimeFormat('uk-UA', { dateStyle: 'medium' }).format(new Date(comment.created_at))}</small></p><div>{comment.body}</div>{username && <button type="button" onClick={() => { setReplyTo(comment); document.getElementById('comment-body')?.focus(); }}>Відповісти</button>}{comments.filter((reply) => reply.parent === comment.id).map((reply) => <div className="post-comment reply" key={reply.id}><p><a href={`#profile?user=${reply.author_id}`}>{reply.author}</a><small>{new Intl.DateTimeFormat('uk-UA', { dateStyle: 'medium' }).format(new Date(reply.created_at))}</small></p><div>{reply.body}</div></div>)}</div>)}
        {username ? <form onSubmit={submitComment}>{replyTo && <p>Відповідь для {replyTo.author} <button type="button" onClick={() => setReplyTo(null)}>Скасувати</button></p>}<label htmlFor="comment-body">Написати відповідь</label><textarea id="comment-body" value={commentText} onChange={(event) => setCommentText(event.target.value)} maxLength={2000} rows={4} required /><button type="submit" disabled={saving}>{saving ? 'Надсилаємо…' : 'Опублікувати'}</button></form> : <p><a href="#login">Увійдіть</a>, щоб відповісти на пост.</p>}
        {commentError && <p role="alert">{commentError}</p>}
      </section>
    </article>}
  </main>;
}
