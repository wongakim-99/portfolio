import { Body, Controller, Delete, Get, Header, HttpCode, Patch, Post, Query, Req } from '@nestjs/common';
import { SkipThrottle, Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { jsonOnly } from '../../../shared/http/json-only.js';
import { assertSameOrigin } from '../../../shared/http/same-origin.js';
import { CurrentUser } from '../../identity/index.js';
import { BlogCommentsService } from '../application/blog-comments.service.js';
import { BlogCommentDto } from './blog.dto.js';

const LOGIN_FIRST = '로그인한 뒤 댓글을 쓸 수 있습니다.';

// 블로그 글 댓글. 읽기는 글을 읽을 수 있는 사람 누구나, 쓰기는 로그인한 회원. 누가 보느냐에 따라 달라서 캐시하지 않음
@Controller('blog')
export class BlogCommentsController {
  constructor(
    private readonly comments: BlogCommentsService,
    private readonly currentUser: CurrentUser,
  ) {}

  @Get('posts/:id/comments')
  @SkipThrottle()
  @Header('Cache-Control', 'private, no-store')
  async list(@Req() req: Request, @Query('after') after?: unknown) {
    return this.comments.list(req.params.id as string, await this.currentUser.find(req), typeof after === 'string' && after ? after : undefined);
  }

  @Post('posts/:id/comments')
  @Throttle({ default: { limit: 40, ttl: 60 * 60_000 } })
  async add(@Body() dto: BlogCommentDto, @Req() req: Request) {
    assertSameOrigin(req);
    jsonOnly(req);
    return { comment: await this.comments.add(req.params.id as string, dto, await this.currentUser.require(req, LOGIN_FIRST)) };
  }

  @Patch('comments/:id')
  async edit(@Body() dto: BlogCommentDto, @Req() req: Request) {
    assertSameOrigin(req);
    jsonOnly(req);
    return { comment: await this.comments.edit(req.params.id as string, dto.body, await this.currentUser.require(req, LOGIN_FIRST)) };
  }

  @Delete('comments/:id')
  @HttpCode(204)
  async remove(@Req() req: Request) {
    assertSameOrigin(req);
    await this.comments.remove(req.params.id as string, await this.currentUser.require(req, LOGIN_FIRST));
  }
}
