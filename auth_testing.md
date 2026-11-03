# Auth-gated testing (Emergent Google Auth)

1. Seed users and sessions:
```
mongosh --eval "
use('test_database');
db.users.updateOne({user_id:'user_test_locked'},{\$set:{email:'locked.user@example.com',name:'Locked User',unlocked:false}},{upsert:true});
db.users.updateOne({user_id:'user_test_unlocked'},{\$set:{email:'unlocked.user@example.com',name:'Unlocked User',unlocked:true}},{upsert:true});
db.user_sessions.updateOne({session_token:'test_session_locked'},{\$set:{user_id:'user_test_locked',expires_at:new Date(Date.now()+30*864e5)}},{upsert:true});
db.user_sessions.updateOne({session_token:'test_session_unlocked'},{\$set:{user_id:'user_test_unlocked',expires_at:new Date(Date.now()+30*864e5)}},{upsert:true});
"
```
2. API: `curl $API/api/auth/me -H "Authorization: Bearer test_session_locked"`
3. Browser: add the cookie before navigating:
```
await page.context.add_cookies([{"name":"session_token","value":"test_session_unlocked","domain":"<preview host>","path":"/","httpOnly":True,"secure":True,"sameSite":"None"}])
```
Checklist: user docs have user_id; session user_id matches; all queries exclude _id; /api/auth/me returns the user (with `unlocked`).
