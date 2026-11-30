-- Permette all'utente db di creare/eliminare database (necessario per le shadow database di Prisma Migrate).
GRANT ALL PRIVILEGES ON *.* TO 'db'@'%' WITH GRANT OPTION;
FLUSH PRIVILEGES;
