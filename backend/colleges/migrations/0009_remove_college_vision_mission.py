from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("colleges", "0008_college_hero_background_image"),
    ]

    operations = [
        migrations.RemoveField(
            model_name="college",
            name="mission",
        ),
        migrations.RemoveField(
            model_name="college",
            name="vision",
        ),
    ]
