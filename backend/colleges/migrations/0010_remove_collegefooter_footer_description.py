from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("colleges", "0009_remove_college_vision_mission"),
    ]

    operations = [
        migrations.RemoveField(
            model_name="collegefooter",
            name="footer_description",
        ),
    ]
