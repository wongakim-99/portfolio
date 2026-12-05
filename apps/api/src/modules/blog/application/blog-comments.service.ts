import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { requireEntityId } from '../../../shared/application/require-id.js';
import { VideoPreviews } from '../../feed/index.js';
import { UserDirectory, type Identity } from '../../identity/index.js';
import { canRead, isVisible, type BlogPost } from '../domain/blog.js';
import { COMMENTS_PER_PAGE, GONE_NAME, threadRoot, type BlogComment } from '../domain/blog-comments.js';
import { BlogCommentRepository, BlogPostRepository } from '../domain/blog.ports.js';
import { readerOf, ReaderAccess } from './reader-access.js';

const POST_MISSING = '글을 찾을 수 없습니다.';
const COMMENT_MISSING = '댓글을 찾을 수 없습니다.';
const LOCKED = '허락받은 사람만 읽는 글이라 댓글도 볼 수 없습니다.';

// 블로그 글 댓글. 글을 읽을 수 있는 사람만 보고, 로그인한 회원이 씀. 응답 모양은 피드 답글과 같아서 화면이 같은 타래를 씀
@Injectable()
export class BlogCommentsService {
  constructor(
    private readonly comments: BlogCommentRepository,
    private readonly posts: BlogPostRepository,
    private readonly access: ReaderAccess,
    private readonly directory: UserDirectory,
    private readonly videos: VideoPreviews,
  ) {}

  // 나만 보기 글은 없는 글로, 잠긴 글은 허락받기 전까지 403
  private async readablePost(id: string, viewer: Identity | null): Promise<BlogPost> {
    const reader = readerOf(viewer);
    const post = await this.posts.findById(requireEntityId(id, POST_MISSING));
    if (!post || !isVisible(post, reader)) throw new NotFoundException(POST_MISSING);
    if (!canRead(post, reader, await this.access.grantsOf(reader))) throw new ForbiddenException(LOCKED);
    return post;
  }

  private async find(id: string): Promise<BlogComment> {
    const comment = await this.comments.findById(requireEntityId(id, COMMENT_MISSING));
    if (!comment) throw new NotFoundException(COMMENT_MISSING);
    return comment;
  }

  // 이름과 사진은 지금 계정에서 가져옴. 유튜브 링크는 저장할 때 확인해 둔 영상만 미리보기로 줌
  private async view(list: BlogComment[]) {
    const ids = list.flatMap((comment) => [comment.authorId, ...(comment.replyToId ? [comment.replyToId] : [])]);
    const [people, videos] = await Promise.all([this.directory.people(ids), Promise.all(list.map((comment) => this.videos.known(comment.body)))]);
    return list.map((comment, i) => {
      const author = people.get(comment.authorId);
      return {
        id: comment.id, postId: comment.postId, body: comment.body, parentId: comment.parentId,
        replyToName: comment.replyToId ? (people.get(comment.replyToId)?.name ?? GONE_NAME) : null,
        video: videos[i]?.[0] ?? null,
        authorId: comment.authorId, authorName: author?.name ?? GONE_NAME, authorAvatarUrl: author?.avatarUrl ?? null,
        createdAt: comment.createdAt, updatedAt: comment.updatedAt,
      };
    });
  }

  /** 오래된 순서로 40개씩. after 뒤를 이어 줌 */
  async list(postId: string, viewer: Identity | null, after?: string) {
    const post = await this.readablePost(postId, viewer);
    const rows = await this.comments.listForPost(post.id, after && requireEntityId(after, COMMENT_MISSING), COMMENTS_PER_PAGE + 1);
    const page = rows.slice(0, COMMENTS_PER_PAGE);
    return { comments: await this.view(page), nextCursor: rows.length > COMMENTS_PER_PAGE ? (page.at(-1)?.id ?? null) : null };
  }

  /** parentId 를 주면 그 댓글에 다는 답글. 답글에 다는 답글도 그 타래의 첫 댓글 아래에 둠 */
  async add(postId: string, input: { body: string; parentId?: string }, author: Identity) {
    const post = await this.readablePost(postId, author);
    let thread: { parentId: string; replyToId: string } | null = null;
    if (input.parentId) {
      const parent = await this.find(input.parentId);
      if (parent.postId !== post.id) throw new NotFoundException(COMMENT_MISSING);
      thread = { parentId: threadRoot(parent), replyToId: parent.authorId };
    }
    await this.videos.remember(input.body);
    const comment = await this.comments.create({
      postId: post.id, parentId: thread?.parentId ?? null, replyToId: thread?.replyToId ?? null, body: input.body, authorId: author.id,
    });
    return (await this.view([comment]))[0]!;
  }

  async edit(id: string, body: string, author: Identity) {
    const comment = await this.find(id);
    if (comment.authorId !== author.id) throw new ForbiddenException('내 댓글만 고칠 수 있습니다.');
    // 글이 그새 잠겼으면 고칠 수도 없음
    await this.readablePost(comment.postId, author);
    await this.videos.remember(body);
    return (await this.view([await this.comments.updateBody(comment.id, body)]))[0]!;
  }

  /** 내 댓글, 또는 주인장이면 누구 댓글이든 지움. 첫 댓글을 지우면 달린 답글도 같이 지움 */
  async remove(id: string, actor: Identity) {
    const comment = await this.find(id);
    if (comment.authorId !== actor.id && !readerOf(actor)?.owner) throw new ForbiddenException('내 댓글만 지울 수 있습니다.');
    await this.comments.deleteMany([comment.id, ...(comment.parentId ? [] : await this.comments.idsForParent(comment.id))]);
  }
}
