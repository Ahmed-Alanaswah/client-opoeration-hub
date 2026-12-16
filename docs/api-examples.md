<div dir="rtl" align="right">

# أمثلة REST API

نفّذ الأمثلة في بيئة تجربة. استخدم معرّف الطلب الذي تعيده عملية الإنشاء في مسار التعديل والسجل. حوّل المحاكي إلى وضع `success` قبل التحقق من الإشعار الناجح.

## أوامر cURL في Bash

<div dir="ltr" align="left">

```bash
# Create
api="${HUB_API_URL:-http://127.0.0.1:4000/api}"
curl -i -X POST "$api/requests" -H "Content-Type: application/json" \
  -d '{"customerName":"Acme Ltd","title":"Cannot log in","description":"Reset email never arrives.","priority":"high","contactEmail":"it@acme.example"}'

# Assign and change status in one call
read -r -p "Request ID: " request_id
curl -X PATCH "$api/requests/$request_id" -H "Content-Type: application/json" \
  -d '{"assigneeId":1,"status":"in_progress"}'

# Filter and read history
curl "$api/requests?status=in_progress&priority=high"
curl "$api/activity?requestId=$request_id"

# Set the simulator mode: success | failure | timeout
curl -X PUT "$api/simulation" -H "Content-Type: application/json" -d '{"mode":"failure"}'
```

</div>

## أوامر PowerShell

<div dir="ltr" align="left">

```powershell
$api = if ($env:HUB_API_URL) { $env:HUB_API_URL } else { 'http://127.0.0.1:4000/api' }
$body = @{
    customerName = 'Acme Ltd'
    title = 'Cannot log in'
    description = 'Reset email never arrives.'
    priority = 'high'
    contactEmail = 'it@acme.example'
} | ConvertTo-Json
$created = Invoke-RestMethod "$api/requests" -Method Post -ContentType application/json -Body $body
$requestUrl = "$api/requests/$($created.data.id)"
Invoke-RestMethod "$api/simulation" -Method Put -ContentType application/json -Body '{"mode":"success"}'
Invoke-RestMethod $requestUrl -Method Patch -ContentType application/json -Body '{"assigneeId":1,"status":"in_progress"}'
Invoke-RestMethod "$api/requests?status=in_progress&priority=high"
Invoke-RestMethod "$api/activity?requestId=$($created.data.id)"
Invoke-RestMethod "$api/integrations"
```

</div>

## أمثلة الإصدار الثاني

<div dir="ltr" align="left">

```bash
# Dashboard, overdue requests and unassigned open requests
api="${HUB_API_URL:-http://127.0.0.1:4000/api}"
curl "$api/dashboard"
curl "$api/requests?sla=breached"
curl "$api/requests?status=open&assignee=unassigned"

# SLA policies in minutes
curl -X PUT "$api/sla/policies" -H "Content-Type: application/json" -d '{"high":240,"medium":1440,"low":4320}'

# Assign an open request with no assignee to the lightest workload
read -r -p "Unassigned request ID: " unassigned_request_id
curl -X POST "$api/requests/$unassigned_request_id/smart-assign"

# When a high-priority request is created unassigned, assign it automatically
curl -X POST "$api/automations/rules" -H "Content-Type: application/json" \
  -d '{"name":"Assign urgent work","trigger":"request_created","conditions":{"priority":"high","assignment":"unassigned"},"action":{"type":"smart_assign"}}'
curl "$api/automations/executions"

# Retry a failed notification and read its attempts (use "id" from the list)
curl "$api/integrations?status=failed"
read -r -p "Notification ID: " notification_id
curl -X POST "$api/integrations/$notification_id/retry"
curl "$api/integrations/$notification_id/attempts"
```

</div>

عند استخدام منفذ بديل، اضبط `HUB_API_URL` في الطرفية التي تنفّذ أمثلة REST، مثل `http://127.0.0.1:43138/api`. هذا المتغير مخصص للأمثلة، بينما يحدد `PORT` منفذ الخادم.

يعيد تحديث الطلب المحفوظ رمز `200` عند فشل الإشعار، وتظهر نتيجة التسليم في الحقل `integration`. هذا مثال مختصر للاستجابة.

<div dir="ltr" align="left">

```json
{
  "data": { "id": 1, "status": "in_progress", "...": "..." },
  "integration": { "eventId": "…", "status": "failed", "error": "Endpoint responded with HTTP 503" }
}
```

</div>

[مرجع نقاط REST API وأكواد الأخطاء](architecture.md#api) · [الإعدادات والمنافذ](setup-guide.md)

</div>
