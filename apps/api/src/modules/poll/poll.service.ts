import { prisma } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';
import { recordAudit } from '../audit/auditLog.service';
import { createNotification } from '../notifications/notification.service';
import { triggerWebhooks } from '../webhooks/webhook.service';

export const createPoll = async (
  tenantId: string,
  data: {
    title: string;
    description?: string;
    expiresAt?: Date;
    options: string[];
  },
  userId: string
) => {
  const poll = await prisma.poll.create({
    data: {
      title: data.title,
      description: data.description,
      expiresAt: data.expiresAt,
      createdById: userId,
      tenantId,
      options: {
        create: data.options.map((text, index) => ({ text, order: index })),
      },
    },
    include: {
      options: true,
      _count: { select: { votes: true } },
    },
  });

  await recordAudit({
    tenantId,
    userId,
    action: 'CREATE',
    entity: 'Poll',
    entityId: poll.id,
    newValue: { title: poll.title },
  });

  // Notify all residents about new poll
  const residents = await prisma.user.findMany({
    where: { tenantId, role: 'RESIDENT' },
    select: { id: true },
  });
  await Promise.all(
    residents.map((r) =>
      createNotification({
        userId: r.id,
        tenantId,
        type: 'POLL_CREATED',
        title: 'New poll created',
        message: `New poll: ${poll.title}`,
        metadata: { pollId: poll.id },
      })
    )
  );

  // Trigger webhook
  await triggerWebhooks(tenantId, 'POLL_CREATED', { poll });

  return poll;
};

export const getPolls = async (
  tenantId: string,
  filters: {
    isActive?: boolean;
    page?: number;
    limit?: number;
  },
  userId?: string
) => {
  const page = Math.max(1, filters.page || 1);
  const limit = Math.min(100, Math.max(1, filters.limit || 20));
  const skip = (page - 1) * limit;

  const where: any = { tenantId };
  if (filters.isActive !== undefined) where.isActive = filters.isActive;

  const [polls, total] = await Promise.all([
    prisma.poll.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        options: {
          include: {
            _count: { select: { votes: true } },
          },
        },
        _count: { select: { votes: true } },
      },
    }),
    prisma.poll.count({ where }),
  ]);

  // If userId provided, get user's votes for all polls
  let userVotes: Record<string, string> = {};
  if (userId && polls.length > 0) {
    const votes = await prisma.pollVote.findMany({
      where: {
        pollId: { in: polls.map((p) => p.id) },
        userId,
      },
      select: { pollId: true, optionId: true },
    });
    userVotes = Object.fromEntries(votes.map((v) => [v.pollId, v.optionId]));
  }

  const pollsWithVotes = polls.map((p) => ({
    ...p,
    userVote: userVotes[p.id] || null,
  }));

  return { polls: pollsWithVotes, total, page, totalPages: Math.ceil(total / limit) };
};

export const getPollById = async (id: string, tenantId: string, userId?: string) => {
  const poll = await prisma.poll.findFirst({
    where: { id, tenantId },
    include: {
      options: {
        include: {
          _count: { select: { votes: true } },
        },
      },
    },
  });

  if (!poll) throw new AppError('Poll not found', 404);

  // If user is provided, check if they've voted
  let userVote: string | null = null;
  if (userId) {
    const vote = await prisma.pollVote.findFirst({
      where: { pollId: id, userId },
      select: { optionId: true },
    });
    userVote = vote?.optionId || null;
  }

  return { ...poll, userVote };
};

export const createVote = async (
  pollId: string,
  optionId: string,
  userId: string,
  tenantId: string
) => {
  // Verify poll exists and is active
  const poll = await prisma.poll.findFirst({
    where: { id: pollId, tenantId },
    include: { options: true },
  });
  if (!poll) throw new AppError('Poll not found', 404);
  if (!poll.isActive) throw new AppError('Poll is not active', 400);

  // Verify option belongs to this poll
  const option = await prisma.pollOption.findFirst({
    where: { id: optionId, pollId },
  });
  if (!option) throw new AppError('Invalid option', 400);

  // Check if user already voted - if so, update their vote
  const existingVote = await prisma.pollVote.findFirst({
    where: { pollId, userId, tenantId },
  });

  let vote;
  if (existingVote) {
    // Update existing vote
    vote = await prisma.pollVote.update({
      where: { id: existingVote.id },
      data: { optionId },
    });

    await recordAudit({
      tenantId,
      userId,
      action: 'UPDATE',
      entity: 'PollVote',
      entityId: vote.id,
      oldValue: { optionId: existingVote.optionId },
      newValue: { optionId },
    });
  } else {
    // Create new vote
    vote = await prisma.pollVote.create({
      data: {
        pollId,
        optionId,
        userId,
        tenantId,
      },
    });

    await recordAudit({
      tenantId,
      userId,
      action: 'CREATE',
      entity: 'PollVote',
      entityId: vote.id,
      newValue: { optionId },
    });
  }

  // Trigger webhook
  await triggerWebhooks(tenantId, 'POLL_VOTE', { pollId, optionId });

  return vote;
};

export const updatePoll = async (
  id: string,
  tenantId: string,
  data: {
    isActive?: boolean;
    expiresAt?: Date;
  },
  userId: string
) => {
  const existing = await prisma.poll.findFirst({
    where: { id, tenantId },
  });
  if (!existing) throw new AppError('Poll not found', 404);

  const poll = await prisma.poll.update({
    where: { id },
    data,
    include: {
      options: true,
    },
  });

  await recordAudit({
    tenantId,
    userId,
    action: 'UPDATE',
    entity: 'Poll',
    entityId: id,
    oldValue: { isActive: existing.isActive },
    newValue: { isActive: data.isActive },
  });

  return poll;
};

export const deletePoll = async (id: string, tenantId: string, userId: string) => {
  const poll = await prisma.poll.findFirst({
    where: { id, tenantId },
  });
  if (!poll) throw new AppError('Poll not found', 404);

  await prisma.poll.delete({ where: { id } });

  await recordAudit({
    tenantId,
    userId,
    action: 'DELETE',
    entity: 'Poll',
    entityId: id,
    oldValue: { title: poll.title },
  });

  return poll;
};