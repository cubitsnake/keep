-- Apply only after the code without these columns is deployed: older code
-- selects them on every session lookup.
ALTER TABLE "User" DROP COLUMN "passsalt",
DROP COLUMN "password";
