/** Wire contract proposal for N0. Not a native permission API. */
export type Protocol = {major: 1; minor: 0};
export type OpaqueId = string;
export type Capability = 'workspace.notes.read'|'workspace.tasks.read'|'workspace.tasks.write'|'files.selected.read'|'files.selected.write'|'app.launch.selected'|'browser.public.navigate'|'browser.public.read'|'agent.status.read'|'agent.mission.dispatch';
export type ErrorCode = 'UNSUPPORTED'|'NOT_AUTHORIZED'|'REVIEW_REQUIRED'|'EXPIRED'|'CANCELLED'|'CONFLICT'|'RATE_LIMITED'|'INVALID_INPUT'|'UNAVAILABLE';
export type Mutation = {kind:'workspace.create'|'workspace.rename';title:string}|{kind:'workspace.select'|'workspace.delete'}|{kind:'adapter.register';name:string;adapterKind:string}|{kind:'adapter.remove';adapterId:OpaqueId}|{kind:'mission.discard';missionId:OpaqueId}|{kind:'mission.restore';undoId:OpaqueId}|{kind:'mission.transition';missionId:OpaqueId;action:'review-local'|'queue-local'}|{kind:'task.create'; title:string}|{kind:'task.transition';taskId:OpaqueId;action:'advance'|'reset'}|{kind:'task.rename';taskId:OpaqueId;title:string}|{kind:'task.delete';taskId:OpaqueId}|{kind:'task.restore';undoId:OpaqueId}|{kind:'note.replace'|'note.create';body:string}|{kind:'note.update';noteId:OpaqueId;body:string}|{kind:'note.delete';noteId:OpaqueId};
export type DraftMission = {workspaceId:OpaqueId;expectedRevision:number;title:string;adapterId:OpaqueId;capabilities:Capability[]};
export type Params = {info:Record<string,never>;workspaceList:Record<string,never>;stateRead:Record<string,never>;stateExport:Record<string,never>;stateCommit:{workspaceId:OpaqueId;expectedRevision:number;change:Mutation};pickResource:{intent:'read'|'write'};launchApp:{appId:OpaqueId};draftMission:DraftMission;requestReview:{workspaceId:OpaqueId;missionId:OpaqueId;expectedRevision:number};decideReview:{reviewId:OpaqueId;decision:'allow-once'|'deny'};cancelOperation:{operationId:OpaqueId};operationStatus:{operationId:OpaqueId}};
export type Request<M extends keyof Params = keyof Params> = {protocol:Protocol;requestId:OpaqueId;method:M;params:Params[M]};
export type HostInfo = {protocol:Protocol;mode:'offline-fake'|'offline-lab-store';supportedMethods:(keyof Params)[];nativeExecution:false};
export type Task = {id:OpaqueId;title:string;status:0|1|2};
export type Note = {id:OpaqueId;body:string;updated:number};
export type Mission = {id:OpaqueId;title:string;adapterLabel:string;requestedCapabilities:Capability[];status:'draft'|'reviewed-local'|'queued-local'};
export type Workspace = {id:OpaqueId;title:string;note:string;notes:Note[];tasks:Task[];missions:Mission[]};
export type VersionedState = {version:1;revision:number;selected:number;workspaces:Workspace[];agents:{id:OpaqueId;name:string;kind:string;connected:false}[]};
export type WorkspaceSummary = {id:OpaqueId;title:string};
export type Results = {info:HostInfo;workspaceList:WorkspaceSummary[];stateRead:VersionedState;stateExport:{archive:string};stateCommit:{revision:number;noteId?:OpaqueId;undoId?:OpaqueId;workspaceId?:OpaqueId;adapterId?:OpaqueId};draftMission:{mission:Mission;revision:number};pickResource:never;launchApp:never;requestReview:never;decideReview:never;cancelOperation:never;operationStatus:never};
export type Response<M extends keyof Params> = {ok:true;requestId:OpaqueId;result:Results[M]}|{ok:false;requestId:OpaqueId|null;error:{code:ErrorCode;message:string}};
export interface HostPortV1 {send<M extends keyof Params>(request:Request<M>):Promise<Response<M>>}
