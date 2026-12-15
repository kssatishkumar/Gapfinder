// API Gateway mapping templates (Velocity/VTL). API Gateway turns each request into a DynamoDB call
// and each DynamoDB response into the JSON the web app expects, with no Lambda in between.
//
// Request bodies are validated against the JSON schema in shared/src/schemas.ts before these run,
// so ids and numbers are known-safe. Free text (the name) always goes through escapeJavaScript.
// The .replaceAll("\\'", "'") is the documented API Gateway idiom: escapeJavaScript escapes ' as \',
// which isn't valid JSON. Unit-tested in infra/test/templates.test.ts.

/** Escaped string value of a VTL expression, safe inside JSON double quotes. */
const esc = (expr: string) => `$util.escapeJavaScript(${expr}).replaceAll("\\\\'", "'")`;

/** PUT /api/sessions → UpdateItem. Only the browser that created a session (same clientId) can update it. */
export const sessionPutRequest = (table: string) => `#set($b = $input.path('$'))
{
  "TableName": "${table}",
  "Key": { "id": { "S": "$b.id" } },
  "UpdateExpression": "SET clientId = :c, #n = :n, answers = :a, step = :s, updatedAt = :t, createdAt = if_not_exists(createdAt, :t)#if($b.completed), completedAt = if_not_exists(completedAt, :t)#end",
  "ConditionExpression": "attribute_not_exists(id) OR clientId = :c",
  "ExpressionAttributeNames": { "#n": "name" },
  "ExpressionAttributeValues": {
    ":c": { "S": "$b.clientId" },
    ":n": { "S": "${esc('$b.name')}" },
    ":a": { "S": "${esc("$input.json('$.answers')")}" },
    ":s": { "N": "$b.step" },
    ":t": { "N": "$context.requestTimeEpoch" }
  }
}`;

export const okResponse = `{"ok": true}`;

/** DynamoDB 400s on PUT: a failed ownership condition becomes 403, anything else 400. */
export const sessionPutClientError = `#set($t = "$input.path('$.__type')")
#if($t.contains("ConditionalCheckFailed"))
#set($context.responseOverride.status = 403)
{"error": "This session belongs to someone else"}
#else
{"error": "Invalid request"}
#end`;

/** GET /api/admin/sessions → Scan. clientId is the ownership secret, so it is never returned. */
export const scanRequest = (table: string) => `{ "TableName": "${table}" }`;

export const sessionsScanResponse = `#set($items = $input.path('$.Items'))
[#foreach($i in $items){"id": "$i.id.S", "name": "${esc('$i.name.S')}", "answers": $i.answers.S, "step": $i.step.N, "createdAt": $i.createdAt.N, "updatedAt": $i.updatedAt.N, "completedAt": #if($i.completedAt)$i.completedAt.N#{else}null#end}#if($foreach.hasNext), #end#end]`;

/** DELETE /api/admin/sessions/{id} → DeleteItem; deleting one that doesn't exist is a 404. */
export const sessionDeleteRequest = (table: string) => `{
  "TableName": "${table}",
  "Key": { "id": { "S": "${esc("$input.params('id')")}" } },
  "ConditionExpression": "attribute_exists(id)"
}`;

export const sessionDeleteClientError = `#set($t = "$input.path('$.__type')")
#if($t.contains("ConditionalCheckFailed"))
#set($context.responseOverride.status = 404)
{"error": "Not found"}
#else
{"error": "Invalid request"}
#end`;

export const serverError = `{"error": "Something went wrong"}`;

// ---------- feedback ----------
// The whole validated body is stored as one JSON string (data), plus the key, the quiz session it
// belongs to, and a server timestamp. Free text (improve) is inside data, so it goes through escapeJavaScript.

/** POST /api/feedback → PutItem. submissionId is new for each submission; a resend is ignored. */
export const feedbackPostRequest = (table: string) => `#set($b = $input.path('$'))
{
  "TableName": "${table}",
  "Item": {
    "submissionId": { "S": "$b.submissionId" },
#if("$!b.sessionId" != "")
    "sessionId": { "S": "$b.sessionId" },
#end
    "createdAt": { "N": "$context.requestTimeEpoch" },
    "data": { "S": "${esc("$input.json('$')")}" }
  },
  "ConditionExpression": "attribute_not_exists(submissionId)"
}`;

/** A repeat of a submission already saved is still a success for the browser. */
export const feedbackPostClientError = `#set($t = "$input.path('$.__type')")
#if($t.contains("ConditionalCheckFailed"))
#set($context.responseOverride.status = 200)
{"ok": true}
#else
{"error": "Invalid request"}
#end`;

/** GET /api/admin/feedback → Scan. data is JSON written by $input.json, so it's emitted as is. */
export const feedbackScanResponse = `#set($items = $input.path('$.Items'))
[#foreach($i in $items){"createdAt": $i.createdAt.N, "feedback": $i.data.S}#if($foreach.hasNext), #end#end]`;

/** DELETE /api/admin/feedback/{id} → DeleteItem; deleting one that doesn't exist is a 404. */
export const feedbackDeleteRequest = (table: string) => `{
  "TableName": "${table}",
  "Key": { "submissionId": { "S": "${esc("$input.params('id')")}" } },
  "ConditionExpression": "attribute_exists(submissionId)"
}`;
