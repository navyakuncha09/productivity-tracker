

**Root Cause**: Server error during User.findOne(), matchPassword(), or token gen. Backend logs show details.

**Progress**: Logs/regex fixed. Server was down - now test.

## TODO Steps (sequential):

### 1. [ ] Start Backend & Check Mongo
```
cd backend && npm start
```
**Expect logs**:
```
MongoDB connected successfully
✅ Auth routes loaded  
✅ Server running on port 5000
```
**If Mongo fail**: Verify .env MONGO_URI, Atlas network access (0.0.0.0/0).

### 2. [ ] Test DB Access
```
curl http://localhost:5000/api/debug/db
```
**Success**: `{"sessions":0,"users":0,"message":"DB counts"}`
**Fail 500**: Mongo/collection issue.

### 3. [ ] Register Test User
```
curl -X POST http://localhost:5000/api/auth/register -H "Content-Type: application/json" -d '{"name":"Test","email":"test@test.com","password":"123456"}'
```
**Backend log expect**:
```
Register request body: { name: 'Test', email: 'test@test.com', password: '123456' }
User created: 66f...
```
**Response**: `{success: true, token: '...', user: {...}}`

### 4. [ ] Login Test
```
curl -X POST http://localhost:5000/api/auth/login -H "Content-Type: application/json" -d '{"email":"test@test.com","password":"123456"}'
```
**Backend log expect**:
```
Login request body: { email: 'test@test.com', password: '123456' }
User found: Yes
Password match: true
```
**Response**: token.

### 5. [ ] Frontend
```
cd frontend && npm run dev
```
Login test@test.com/123456 -> dashboard.

### 6. [ ] If Still 500
- Paste **backend logs** during curl.
- Check MongoDB 'users' collection (Compass/Atlas).
- Test bcrypt: `node -e "const bcrypt = require('bcryptjs'); console.log(bcrypt.compareSync('123456', '<hashed pass>'))"`

## DIAG

