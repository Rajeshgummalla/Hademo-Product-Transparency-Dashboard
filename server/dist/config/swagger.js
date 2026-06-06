"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.swaggerDocument = void 0;
exports.swaggerDocument = {
    openapi: '3.0.0',
    info: {
        title: 'Hedamo Product Transparency Dashboard API',
        version: '1.0.0',
        description: 'Enterprise API Documentation for product compliance, analytics, and auditing.'
    },
    servers: [
        {
            url: 'http://localhost:5000/api',
            description: 'Development Server'
        }
    ],
    components: {
        securitySchemes: {
            BearerAuth: {
                type: 'http',
                scheme: 'bearer',
                bearerFormat: 'JWT'
            }
        }
    },
    paths: {
        '/auth/register': {
            post: {
                summary: 'Register a new user',
                tags: ['Authentication'],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['firstName', 'lastName', 'email', 'password'],
                                properties: {
                                    firstName: { type: 'string' },
                                    lastName: { type: 'string' },
                                    email: { type: 'string', format: 'email' },
                                    password: { type: 'string', minimum: 6 },
                                    role: { type: 'string', enum: ['super_admin', 'compliance_officer', 'product_manager', 'viewer'] }
                                }
                            }
                        }
                    }
                },
                responses: {
                    201: { description: 'Registration successful' },
                    400: { description: 'Email already registered' }
                }
            }
        },
        '/auth/login': {
            post: {
                summary: 'Login user and get tokens',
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
                                    password: { type: 'string' }
                                }
                            }
                        }
                    }
                },
                responses: {
                    200: { description: 'Login successful' },
                    401: { description: 'Invalid email or password' }
                }
            }
        },
        '/auth/logout': {
            post: {
                summary: 'Clear user session and cookies',
                tags: ['Authentication'],
                responses: {
                    200: { description: 'Logged out successfully' }
                }
            }
        },
        '/auth/refresh': {
            post: {
                summary: 'Refresh access tokens',
                tags: ['Authentication'],
                responses: {
                    200: { description: 'Access token generated' },
                    401: { description: 'Refresh token invalid or missing' }
                }
            }
        },
        '/products': {
            get: {
                summary: 'Get all products with filtering & pagination',
                tags: ['Products'],
                security: [{ BearerAuth: [] }],
                parameters: [
                    { name: 'search', in: 'query', schema: { type: 'string' } },
                    { name: 'status', in: 'query', schema: { type: 'string', enum: ['published', 'draft', 'needs_attention'] } },
                    { name: 'category', in: 'query', schema: { type: 'string' } },
                    { name: 'scoreMin', in: 'query', schema: { type: 'integer' } },
                    { name: 'scoreMax', in: 'query', schema: { type: 'integer' } },
                    { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
                    { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } }
                ],
                responses: {
                    200: { description: 'List of matching products' }
                }
            },
            post: {
                summary: 'Create a new product',
                tags: ['Products'],
                security: [{ BearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['name', 'category', 'description', 'ingredients'],
                                properties: {
                                    name: { type: 'string' },
                                    category: { type: 'string' },
                                    description: { type: 'string' },
                                    ingredients: {
                                        type: 'array',
                                        items: {
                                            type: 'object',
                                            properties: {
                                                name: { type: 'string' },
                                                percentage: { type: 'number' },
                                                sourcing: { type: 'string' }
                                            }
                                        }
                                    },
                                    certifications: {
                                        type: 'array',
                                        items: {
                                            type: 'object',
                                            properties: {
                                                type: { type: 'string' },
                                                id: { type: 'string' },
                                                issuer: { type: 'string' }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                },
                responses: {
                    201: { description: 'Product created successfully' }
                }
            }
        },
        '/products/{id}': {
            get: {
                summary: 'Get details for a single product',
                tags: ['Products'],
                security: [{ BearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                responses: {
                    200: { description: 'Details of the product' },
                    404: { description: 'Product not found' }
                }
            },
            put: {
                summary: 'Update details for a single product',
                tags: ['Products'],
                security: [{ BearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                requestBody: {
                    required: true,
                    content: { 'application/json': { schema: { type: 'object' } } }
                },
                responses: {
                    200: { description: 'Product updated successfully' },
                    404: { description: 'Product not found' }
                }
            },
            delete: {
                summary: 'Delete a single product',
                tags: ['Products'],
                security: [{ BearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                responses: {
                    200: { description: 'Product deleted' },
                    404: { description: 'Product not found' }
                }
            }
        },
        '/products/stats': {
            get: {
                summary: 'Get aggregate dashboard metrics',
                tags: ['Products'],
                security: [{ BearerAuth: [] }],
                responses: {
                    200: { description: 'Calculated totals and averages' }
                }
            }
        },
        '/analytics/{id}': {
            get: {
                summary: 'Get compliance AI assessment details for a product',
                tags: ['Analytics'],
                security: [{ BearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                responses: {
                    200: { description: 'AI assessment analysis' }
                }
            }
        },
        '/analytics/{id}/recalculate': {
            post: {
                summary: 'Force recalculation of compliance score',
                tags: ['Analytics'],
                security: [{ BearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                responses: {
                    200: { description: 'Score recalculated successfully' }
                }
            }
        }
    }
};
//# sourceMappingURL=swagger.js.map