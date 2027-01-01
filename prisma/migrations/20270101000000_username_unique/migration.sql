-- Usernames are unique regardless of case. Prisma's schema cannot describe an
-- index on an expression, so it exists only here.
CREATE UNIQUE INDEX "User_username_lower_key" ON "User"(lower("username"));
