BEGIN;

-- Create the role if the seeder hasn't already
INSERT INTO "AspNetRoles" ("Id", "Name", "NormalizedName", "ConcurrencyStamp")
SELECT gen_random_uuid()::text, 'Admin', 'ADMIN', gen_random_uuid()::text
	WHERE NOT EXISTS (SELECT 1 FROM "AspNetRoles" WHERE "NormalizedName" = 'ADMIN');

WITH input AS (
	SELECT
		'admin'               AS username,
		'admin@example.com'   AS email,
		'2637a5c30af69a7bad877fdb65fbd78b'     AS password_hash,
		DATE '1990-01-01'     AS birth_date,
		'0600000000'          AS phone,
		'Voorbeeldstraat 1'   AS address
),
	 new_user AS (
INSERT INTO "AspNetUsers" (
	"Id", "UserName", "NormalizedUserName", "Email", "NormalizedEmail",
	"EmailConfirmed", "PasswordHash", "SecurityStamp", "ConcurrencyStamp",
	"PhoneNumber", "PhoneNumberConfirmed", "TwoFactorEnabled",
	"LockoutEnabled", "AccessFailedCount", "BirthDate", "Address"
)
SELECT
	gen_random_uuid()::text, username, upper(username), email, upper(email),
	TRUE, password_hash, upper(gen_random_uuid()::text), gen_random_uuid()::text,
	phone, FALSE, FALSE,
	TRUE, 0, birth_date, address
FROM input
		 RETURNING "Id"
)
INSERT INTO "AspNetUserRoles" ("UserId", "RoleId")
SELECT new_user."Id", r."Id"
FROM new_user
		 JOIN "AspNetRoles" r ON r."NormalizedName" = 'ADMIN';

COMMIT;