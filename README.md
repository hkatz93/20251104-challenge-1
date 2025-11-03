# Notes for production-ready code:

## Added configurations:
- eslint - lint is common for all programming, prevents many obvious mistakes in variables useage, etc.
- node version 20 to < 25, code does not work in node 25
- msw moved into devDependencies - this is not needed for production
- "@fastify/helmet": "^11.0.0", --> improved security via HTTP headers (e.g. Content Security Policy)
- "@fastify/rate-limit": "^9.0.0" --> rate limits are important for production
- dotenv added for configuration

## Wishlist (given more time):
- webpack for optimizing code
- make .env file name conventions specific to dev test production (so no accidental re-use)
- change to TypeScript. input validation and static typing is a big plus for maintainence (better IDE suggestions, too)
- git actions to run the jest tests before allowing merge in pull request

## non-configuration issues
- needs authentication
- needs testing for fastify routes, not just utilities
- logging needs to have persistant storage for production