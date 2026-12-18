IF OBJECT_ID('dbo.Live_Session_Viewers', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Live_Session_Viewers (
        SessionID INT NOT NULL,
        ViewerID UNIQUEIDENTIFIER NOT NULL,
        JoinedAt DATETIME2 NOT NULL CONSTRAINT DF_Live_Session_Viewers_JoinedAt DEFAULT GETDATE(),
        LastSeenAt DATETIME2 NOT NULL CONSTRAINT DF_Live_Session_Viewers_LastSeenAt DEFAULT GETDATE(),
        CONSTRAINT PK_Live_Session_Viewers PRIMARY KEY (SessionID, ViewerID),
        CONSTRAINT FK_Live_Session_Viewers_Session FOREIGN KEY (SessionID)
            REFERENCES dbo.Live_Sessions(SessionID) ON DELETE CASCADE
    );
END;
