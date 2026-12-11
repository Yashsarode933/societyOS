/**
 * OpenAPI/OpenAPI Specification for SocietyOS Public API
 * Version: 1.0.0
 */

export const openApiSpec = {
  openapi: '3.0.0',
  info: {
    title: 'SocietyOS API',
    description: 'Multi-tenant housing society management platform API',
    version: '1.0.0',
    contact: {
      name: 'SocietyOS Support',
    },
  },
  servers: [
    {
      url: 'https://api.societyos.com/api/v1',
      description: 'Production server',
    },
    {
      url: 'http://localhost:3000/api/v1',
      description: 'Development server',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
      apiKey: {
        type: 'apiKey',
        in: 'header',
        name: 'X-API-Key',
      },
    },
    schemas: {
      User: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          email: { type: 'string', format: 'email' },
          firstName: { type: 'string' },
          lastName: { type: 'string' },
          role: { type: 'string', enum: ['RESIDENT', 'MANAGER', 'ADMIN', 'SUPER_ADMIN'] },
          flatNumber: { type: 'string' },
          block: { type: 'string' },
        },
      },
      Payment: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          amount: { type: 'number' },
          currency: { type: 'string', enum: ['INR', 'USD', 'EUR', 'GBP', 'AUD'] },
          status: { type: 'string', enum: ['PENDING', 'PAID', 'OVERDUE', 'CANCELLED'] },
          dueDate: { type: 'string', format: 'date' },
          paidAt: { type: 'string', format: 'date-time' },
        },
      },
      Complaint: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          title: { type: 'string' },
          description: { type: 'string' },
          status: { type: 'string', enum: ['OPEN', 'IN_PROGRESS', 'RESOLVED'] },
          priority: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH'] },
        },
      },
      Amenity: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          description: { type: 'string' },
          capacity: { type: 'integer' },
        },
      },
    },
  },
  paths: {
    '/api/v1/auth/login': {
      post: {
        summary: 'Login with email and password',
        tags: ['Authentication'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Successful login',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: {
                      type: 'object',
                      properties: {
                        token: { type: 'string' },
                        user: { $ref: '#/components/schemas/User' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/v1/auth/register': {
      post: {
        summary: 'Register a new user',
        tags: ['Authentication'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password', 'name'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string' },
                  firstName: { type: 'string' },
                  lastName: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Successful registration',
          },
        },
      },
    },
    '/api/v1/payments': {
      get: {
        summary: 'Get payments for authenticated user',
        tags: ['Payments'],
        security: [{ bearerAuth: [] }],
        responses: {
          '200': {
            description: 'List of payments',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/Payment' },
                },
              },
            },
          },
        },
      },
    },
    '/api/v1/complaints': {
      get: {
        summary: 'Get complaints for resident',
        tags: ['Complaints'],
        security: [{ bearerAuth: [] }],
        responses: {
          '200': {
            description: 'List of complaints',
          },
        },
      },
      post: {
        summary: 'Create a new complaint',
        tags: ['Complaints'],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['title', 'description'],
                properties: {
                  title: { type: 'string' },
                  description: { type: 'string' },
                  priority: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH'] },
                },
              },
            },
          },
        },
      },
    },
    '/api/v1/amenities': {
      get: {
        summary: 'Get available amenities',
        tags: ['Amenities'],
        security: [{ bearerAuth: [] }],
        responses: {
          '200': {
            description: 'List of amenities',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/Amenity' },
                },
              },
            },
          },
        },
      },
    },
    '/api/v1/api/keys': {
      get: {
        summary: 'Get API keys (MANAGER+)',
        tags: ['API Keys'],
        security: [{ bearerAuth: [] }],
      },
      post: {
        summary: 'Create new API key (MANAGER+)',
        tags: ['API Keys'],
        security: [{ bearerAuth: [] }],
      },
    },
  },
};
