import { prisma } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';
import { recordAudit } from '../audit/auditLog.service';
import { createNotification } from '../notifications/notification.service';
import { triggerWebhooks } from '../webhooks/webhook.service';

export const createPost = async (
  tenantId: string,
  data: { title: string; content: string; category?: string },
  userId: string
) => {
  const postData = {
    title: data.title,
    content: data.content,
    category: (data.category || 'GENERAL') as 'GENERAL' | 'HELP' | 'ANNOUNCEMENT' | 'SUGGESTION',
    userId,
    tenantId,
  };

  const post = await prisma.forumPost.create({
    data: postData,
    include: {
      user: { select: { id: true, firstName: true, lastName: true } },
      _count: { select: { replies: true } },
    },
  });

  await recordAudit({
    tenantId,
    userId,
    action: 'CREATE',
    entity: 'ForumPost',
    entityId: post.id,
    newValue: { title: post.title },
  });

  // Notify all residents about new forum post
  const residents = await prisma.user.findMany({
    where: { tenantId, role: 'RESIDENT' },
    select: { id: true },
  });
  await Promise.all(
    residents.map((r) =>
      createNotification({
        userId: r.id,
        tenantId,
        type: 'FORUM_POST',
        title: 'New forum post',
        message: `${post.user?.firstName || 'Someone'} posted: ${post.title}`,
        metadata: { postId: post.id },
      })
    )
  );

  // Trigger webhook
  await triggerWebhooks(tenantId, 'FORUM_POST_CREATED', { post });

  return post;
};

export const getPosts = async (
  tenantId: string,
  filters: {
    page?: number;
    limit?: number;
    includeReplies?: boolean;
    category?: string;
  }
) => {
  const page = Math.max(1, filters.page || 1);
  const limit = Math.min(100, Math.max(1, filters.limit || 20));
  const skip = (page - 1) * limit;

  const includeReplies = filters.includeReplies ?? false;

  const where: any = { tenantId };
  if (filters.category) where.category = filters.category;

  const [posts, total] = await Promise.all([
    prisma.forumPost.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, firstName: true, lastName: true } },
        ...(includeReplies
          ? {
              replies: {
                take: 10,
                orderBy: { createdAt: 'desc' },
                include: {
                  user: { select: { id: true, firstName: true, lastName: true } },
                },
              },
            }
          : {}),
        _count: { select: { replies: true } },
      },
    }),
    prisma.forumPost.count({ where }),
  ]);

  return { posts, total, page, totalPages: Math.ceil(total / limit) };
};

export const getPostById = async (id: string, tenantId: string) => {
  const post = await prisma.forumPost.findFirst({
    where: { id, tenantId },
    include: {
      user: { select: { id: true, firstName: true, lastName: true } },
      replies: {
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, firstName: true, lastName: true } },
        },
      },
      _count: { select: { replies: true } },
    },
  });

  if (!post) throw new AppError('Post not found', 404);

  return post;
};

export const createReply = async (
  postId: string,
  content: string,
  userId: string,
  tenantId: string
) => {
  const post = await prisma.forumPost.findFirst({
    where: { id: postId, tenantId },
    include: {
      user: { select: { id: true, firstName: true } },
    },
  });
  if (!post) throw new AppError('Post not found', 404);

  const reply = await prisma.forumReply.create({
    data: {
      postId,
      content,
      userId,
      tenantId,
    },
    include: {
      user: { select: { id: true, firstName: true, lastName: true } },
    },
  });

  await recordAudit({
    tenantId,
    userId,
    action: 'CREATE',
    entity: 'ForumReply',
    entityId: reply.id,
    newValue: { postId: reply.postId },
  });

  // Notify post author and managers about reply
  const managers = await prisma.user.findMany({
    where: {
      tenantId,
      role: { in: ['MANAGER', 'ADMIN'] },
    },
    select: { id: true },
  });

  const notifyUserIds = [post.userId, ...managers.map((m) => m.id)].filter(
    (id) => id !== userId
  );

  if (notifyUserIds.length > 0) {
    await Promise.all(
      notifyUserIds.map((notifyId) =>
        createNotification({
          userId: notifyId,
          tenantId,
          type: 'FORUM_REPLY',
          title: 'New reply on your post',
          message: `${reply.user.firstName} replied to your forum post`,
          metadata: { postId, replyId: reply.id },
        })
      )
    );
  }

  // Trigger webhook
  await triggerWebhooks(tenantId, 'FORUM_REPLY', { postId, replyId: reply.id });

  return reply;
};

export const deletePost = async (id: string, tenantId: string, userId: string) => {
  const post = await prisma.forumPost.findFirst({
    where: { id, tenantId },
  });
  if (!post) throw new AppError('Post not found', 404);

  await prisma.forumPost.delete({ where: { id } });

  await recordAudit({
    tenantId,
    userId,
    action: 'DELETE',
    entity: 'ForumPost',
    entityId: id,
    oldValue: { title: post.title },
  });

  return post;
};

export const deleteReply = async (id: string, tenantId: string, userId: string) => {
  const reply = await prisma.forumReply.findFirst({
    where: { id, tenantId },
  });
  if (!reply) throw new AppError('Reply not found', 404);

  await prisma.forumReply.delete({ where: { id } });

  await recordAudit({
    tenantId,
    userId,
    action: 'DELETE',
    entity: 'ForumReply',
    entityId: id,
  });

  return reply;
};