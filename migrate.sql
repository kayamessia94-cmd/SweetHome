-- Run once in SSMS, after sweethome_database.sql
USE sweethome;
GO
ALTER TABLE houses ADD title VARCHAR(150) NULL, area VARCHAR(80) NULL, type VARCHAR(20) NULL,
                       baths INT NULL, offer VARCHAR(4) NOT NULL DEFAULT 'rent' CHECK (offer IN ('rent','sale'));
GO
