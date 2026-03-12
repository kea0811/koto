#!/usr/bin/env npx tsx
import { MongoClient, ObjectId } from 'mongodb';
import * as fs from 'fs';
import * as path from 'path';

// Read .env.local file
const envPath = path.join(process.cwd(), '.env.local');
const envContent = fs.readFileSync(envPath, 'utf-8');
const envVars: Record<string, string> = {};
envContent.split('\n').forEach(line => {
  const [key, ...valueParts] = line.split('=');
  if (key && valueParts.length > 0) {
    envVars[key.trim()] = valueParts.join('=').trim();
  }
});

const MONGODB_URI = envVars.MONGODB_URI;
if (!MONGODB_URI) {
  console.error('MONGODB_URI not found in .env.local');
  process.exit(1);
}

async function seedTranslationKeys() {
  const client = new MongoClient(MONGODB_URI);
  
  try {
    console.log('Connecting to MongoDB...');
    await client.connect();
    console.log('Connected to MongoDB successfully');
    
    const dbName = 'koto';
    const db = client.db(dbName);
    console.log(`Using database: ${dbName}`);
    
    // Get existing projects
    const projects = await db.collection('projects').find({}).toArray();
    console.log(`Found ${projects.length} projects`);
    
    if (projects.length === 0) {
      console.log('No projects found. Creating sample projects...');
      
      // Create sample projects
      const sampleProjects = [
        {
          _id: new ObjectId(),
          name: 'Main Website',
          slug: 'main-website',
          description: 'Main company website translations',
          primary_language: 'en',
          target_languages: ['es', 'fr', 'de', 'ja', 'zh'],
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          _id: new ObjectId(),
          name: 'Mobile App',
          slug: 'mobile-app',
          description: 'Mobile application translations',
          primary_language: 'en',
          target_languages: ['es', 'fr', 'de', 'pt', 'it'],
          created_at: new Date(),
          updated_at: new Date()
        }
      ];
      
      await db.collection('projects').insertMany(sampleProjects);
      projects.push(...sampleProjects);
      console.log('Created 2 sample projects');
    }
    
    // Clear existing translation keys
    await db.collection('translation_keys').deleteMany({});
    console.log('Cleared existing translation keys');
    
    // Sample translation keys for each project
    const translationKeys = [];
    
    for (const project of projects) {
      const projectKeys = [
        // Common keys
        {
          key: 'common.welcome',
          namespace: 'common',
          description: 'Welcome message shown on homepage',
          project_id: project._id.toString(),
          project_name: project.name,
          translations: {
            en: 'Welcome',
            es: 'Bienvenido',
            fr: 'Bienvenue',
            de: 'Willkommen',
            ja: 'ようこそ',
            zh: '欢迎',
            pt: 'Bem-vindo',
            it: 'Benvenuto'
          },
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          key: 'common.hello',
          namespace: 'common',
          description: 'Generic greeting',
          project_id: project._id.toString(),
          project_name: project.name,
          translations: {
            en: 'Hello',
            es: 'Hola',
            fr: 'Bonjour',
            de: 'Hallo',
            ja: 'こんにちは',
            zh: '你好',
            pt: 'Olá',
            it: 'Ciao'
          },
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          key: 'common.goodbye',
          namespace: 'common',
          description: 'Farewell message',
          project_id: project._id.toString(),
          project_name: project.name,
          translations: {
            en: 'Goodbye',
            es: 'Adiós',
            fr: 'Au revoir',
            de: 'Auf Wiedersehen',
            ja: '', // Missing translation
            zh: '再见',
            pt: 'Adeus',
            it: '' // Missing translation
          },
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          key: 'common.yes',
          namespace: 'common',
          description: 'Affirmative response',
          project_id: project._id.toString(),
          project_name: project.name,
          translations: {
            en: 'Yes',
            es: 'Sí',
            fr: 'Oui',
            de: 'Ja',
            ja: 'はい',
            zh: '是',
            pt: 'Sim',
            it: 'Sì'
          },
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          key: 'common.no',
          namespace: 'common',
          description: 'Negative response',
          project_id: project._id.toString(),
          project_name: project.name,
          translations: {
            en: 'No',
            es: 'No',
            fr: 'Non',
            de: 'Nein',
            ja: 'いいえ',
            zh: '否',
            pt: 'Não',
            it: 'No'
          },
          created_at: new Date(),
          updated_at: new Date()
        },
        // Auth keys
        {
          key: 'auth.login',
          namespace: 'auth',
          description: 'Login button text',
          project_id: project._id.toString(),
          project_name: project.name,
          translations: {
            en: 'Log In',
            es: 'Iniciar Sesión',
            fr: 'Connexion',
            de: 'Anmelden',
            ja: 'ログイン',
            zh: '登录',
            pt: 'Entrar',
            it: 'Accedi'
          },
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          key: 'auth.logout',
          namespace: 'auth',
          description: 'Logout button text',
          project_id: project._id.toString(),
          project_name: project.name,
          translations: {
            en: 'Log Out',
            es: 'Cerrar Sesión',
            fr: 'Déconnexion',
            de: 'Abmelden',
            ja: 'ログアウト',
            zh: '登出',
            pt: 'Sair',
            it: 'Esci'
          },
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          key: 'auth.signup',
          namespace: 'auth',
          description: 'Sign up button text',
          project_id: project._id.toString(),
          project_name: project.name,
          translations: {
            en: 'Sign Up',
            es: 'Registrarse',
            fr: "S'inscrire",
            de: 'Registrieren',
            ja: '', // Missing translation
            zh: '注册',
            pt: '', // Missing translation
            it: 'Registrati'
          },
          created_at: new Date(),
          updated_at: new Date()
        },
        // Error keys
        {
          key: 'errors.notFound',
          namespace: 'errors',
          description: '404 error message',
          project_id: project._id.toString(),
          project_name: project.name,
          translations: {
            en: 'Page not found',
            es: 'Página no encontrada',
            fr: 'Page non trouvée',
            de: 'Seite nicht gefunden',
            ja: 'ページが見つかりません',
            zh: '页面未找到',
            pt: 'Página não encontrada',
            it: 'Pagina non trovata'
          },
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          key: 'errors.serverError',
          namespace: 'errors',
          description: '500 error message',
          project_id: project._id.toString(),
          project_name: project.name,
          translations: {
            en: 'Server error',
            es: '', // Missing translation
            fr: 'Erreur du serveur',
            de: '', // Missing translation
            ja: '', // Missing translation
            zh: '服务器错误',
            pt: 'Erro do servidor',
            it: '' // Missing translation
          },
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          key: 'errors.unauthorized',
          namespace: 'errors',
          description: 'Unauthorized access message',
          project_id: project._id.toString(),
          project_name: project.name,
          translations: {
            en: 'Unauthorized access',
            es: 'Acceso no autorizado',
            fr: 'Accès non autorisé',
            de: 'Unbefugter Zugriff',
            ja: '', // Missing translation
            zh: '', // Missing translation
            pt: '', // Missing translation
            it: 'Accesso non autorizzato'
          },
          created_at: new Date(),
          updated_at: new Date()
        }
      ];
      
      translationKeys.push(...projectKeys);
    }
    
    // Insert translation keys
    const result = await db.collection('translation_keys').insertMany(translationKeys);
    console.log(`✅ Successfully inserted ${result.insertedCount} translation keys`);
    
    // Show statistics
    const stats = {
      totalKeys: translationKeys.length,
      byProject: projects.map(p => ({
        name: p.name,
        count: translationKeys.filter(k => k.project_id === p._id.toString()).length
      })),
      byNamespace: {
        common: translationKeys.filter(k => k.namespace === 'common').length,
        auth: translationKeys.filter(k => k.namespace === 'auth').length,
        errors: translationKeys.filter(k => k.namespace === 'errors').length
      }
    };
    
    console.log('\n📊 Translation Keys Statistics:');
    console.log(`Total Keys: ${stats.totalKeys}`);
    console.log('\nBy Project:');
    stats.byProject.forEach(p => {
      console.log(`  - ${p.name}: ${p.count} keys`);
    });
    console.log('\nBy Namespace:');
    console.log(`  - common: ${stats.byNamespace.common} keys`);
    console.log(`  - auth: ${stats.byNamespace.auth} keys`);
    console.log(`  - errors: ${stats.byNamespace.errors} keys`);
    
    console.log('\n✅ Translation keys seeded successfully!');
    console.log('You can now view them in the Translations page.');
    
  } catch (error) {
    console.error('Error seeding translation keys:', error);
    process.exit(1);
  } finally {
    await client.close();
    console.log('MongoDB connection closed');
  }
}

// Run the seed function
seedTranslationKeys().catch(console.error);