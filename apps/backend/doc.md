// ✅ with data
return reply.send({ data: themes });
return reply.send({ data: theme });
return reply.send({ message: "Created", data: theme });

// ✅ without data
return reply.send({ message: "Theme deleted successfully" });

// ✅ error
return reply.status(404).send({ message: "Theme not found" });
return reply.status(400).send({ message: "Invalid input" });
// or just throw
throw app.httpErrors.notFound("Theme not found");