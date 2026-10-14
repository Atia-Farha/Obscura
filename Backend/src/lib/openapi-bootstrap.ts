// src/lib/openapi-bootstrap.ts
// Augment zod with the .openapi() method. Import this once at the top of every
// module that defines schemas or registers OpenAPI paths.
import { z } from "zod";
import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";

extendZodWithOpenApi(z);

export { z };
