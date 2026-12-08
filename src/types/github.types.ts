export interface RepositorySummary {
    name: string;
    fullName: string;
    description: string;
    private: boolean;
    htmlUrl: string;
    defaultBranch: string;
}

export interface IssueSummary {
    number: number;
    title: string;
    state: string;
    htmlUrl: string;
    createdAt: string;
    author: string;
}

export interface CommitResult {
    path: string;
    commitSha: string;
    commitMessage: string;
    htmlUrl: string;
    action: 'created' | 'updated';
}

export interface CommitSummary {
    sha: string;
    message: string;
    author: string;
    date: string;
    htmlUrl: string;
}
