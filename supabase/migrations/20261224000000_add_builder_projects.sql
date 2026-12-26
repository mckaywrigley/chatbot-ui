--------------- BUILDER PROJECTS ---------------

-- TABLE --

CREATE TABLE IF NOT EXISTS builder_projects (
    -- ID
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- REQUIRED RELATIONSHIPS
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,

    -- OPTIONAL RELATIONSHIPS
    folder_id UUID REFERENCES folders(id) ON DELETE SET NULL,

    -- METADATA
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ,

    -- REQUIRED
    name TEXT NOT NULL CHECK (char_length(name) <= 200),
    model TEXT NOT NULL DEFAULT 'gpt-4o' CHECK (char_length(model) <= 1000)
);

-- INDEXES --

CREATE INDEX idx_builder_projects_user_id ON builder_projects (user_id);
CREATE INDEX idx_builder_projects_workspace_id ON builder_projects (workspace_id);

-- RLS --

ALTER TABLE builder_projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow full access to own builder_projects"
    ON builder_projects
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

-- TRIGGERS --

CREATE TRIGGER update_builder_projects_updated_at
BEFORE UPDATE ON builder_projects
FOR EACH ROW
EXECUTE PROCEDURE update_updated_at_column();

--------------- BUILDER MESSAGES ---------------

-- TABLE --

CREATE TABLE IF NOT EXISTS builder_messages (
    -- ID
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- REQUIRED RELATIONSHIPS
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    project_id UUID NOT NULL REFERENCES builder_projects(id) ON DELETE CASCADE,

    -- METADATA
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ,

    -- REQUIRED
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
    type TEXT NOT NULL DEFAULT 'result' CHECK (type IN ('result', 'error')),
    content TEXT NOT NULL CHECK (char_length(content) <= 100000)
);

-- INDEXES --

CREATE INDEX idx_builder_messages_user_id ON builder_messages (user_id);
CREATE INDEX idx_builder_messages_project_id ON builder_messages (project_id);

-- RLS --

ALTER TABLE builder_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow full access to own builder_messages"
    ON builder_messages
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

-- TRIGGERS --

CREATE TRIGGER update_builder_messages_updated_at
BEFORE UPDATE ON builder_messages
FOR EACH ROW
EXECUTE PROCEDURE update_updated_at_column();

--------------- BUILDER FRAGMENTS ---------------

-- TABLE --

CREATE TABLE IF NOT EXISTS builder_fragments (
    -- ID
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- REQUIRED RELATIONSHIPS
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    project_id UUID NOT NULL REFERENCES builder_projects(id) ON DELETE CASCADE,
    message_id UUID NOT NULL UNIQUE REFERENCES builder_messages(id) ON DELETE CASCADE,

    -- METADATA
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ,

    -- REQUIRED
    title TEXT NOT NULL CHECK (char_length(title) <= 200),
    files JSONB NOT NULL DEFAULT '{}'::jsonb,

    -- OPTIONAL
    sandbox_url TEXT CHECK (sandbox_url IS NULL OR char_length(sandbox_url) <= 2000)
);

-- INDEXES --

CREATE INDEX idx_builder_fragments_user_id ON builder_fragments (user_id);
CREATE INDEX idx_builder_fragments_project_id ON builder_fragments (project_id);
CREATE INDEX idx_builder_fragments_message_id ON builder_fragments (message_id);

-- RLS --

ALTER TABLE builder_fragments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow full access to own builder_fragments"
    ON builder_fragments
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

-- TRIGGERS --

CREATE TRIGGER update_builder_fragments_updated_at
BEFORE UPDATE ON builder_fragments
FOR EACH ROW
EXECUTE PROCEDURE update_updated_at_column();
