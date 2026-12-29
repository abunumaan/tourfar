import { PrismaClient, UserRole } from '@prisma/client';
import * as argon2 from 'argon2';
const db = new PrismaClient();
async function main(){
 const username=process.env.INITIAL_ADMIN_USERNAME; const password=process.env.INITIAL_ADMIN_PASSWORD;
 if(!username||!password||password.length<12) throw new Error('Set INITIAL_ADMIN_USERNAME and a 12+ character INITIAL_ADMIN_PASSWORD');
 const passwordHash=await argon2.hash(password,{type:argon2.argon2id});
 await db.user.upsert({where:{username},update:{passwordHash,role:UserRole.SUPER_ADMIN,isActive:true},create:{username,passwordHash,role:UserRole.SUPER_ADMIN}});
 console.log(`Initial administrator ensured: ${username}`);
}
main().finally(()=>db.$disconnect());
